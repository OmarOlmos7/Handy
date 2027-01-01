#!/usr/bin/env bash
# Actualiza la app sin retirar la versión que funciona hasta comprobar que la nueva está sana.
# Uso (después de git pull):  cd /opt/retroalimenta && git pull && bash despliegue/actualizar.sh
#
# 1. Construye la imagen nueva mientras la actual sigue atendiendo.
# 2. Prueba de humo: arranca la imagen nueva aislada (sin red y con datos vacíos) y espera a que
#    /api/salud responda bien. Si no, se cancela y la versión actual sigue intacta.
# 3. Cambia a la nueva (unos segundos; Caddy retiene las peticiones mientras tanto) y espera a
#    que salga "healthy" con los datos reales.
# 4. Si no sale sana, regresa sola a la imagen anterior.
# No se corren dos apps a la vez sobre los mismos datos: la base es un archivo JSON con un solo
# escritor, y dos procesos escribiendo al mismo tiempo podrían perder cambios.
source "$(dirname "$0")/vigilancia/comun.sh"

exec 9>"$CANDADO"
flock -w 600 9 || { registrar "Otro proceso (respaldo o despliegue) tiene el candado; intenta en unos minutos."; exit 1; }

PRUEBA="ieureka-prueba-despliegue"
limpiar_prueba() { docker rm -f -v "$PRUEBA" >/dev/null 2>&1 || true; }
trap limpiar_prueba EXIT

registrar "Inicio de actualización ($(git rev-parse --short HEAD 2>/dev/null || echo '?'))."

hay_anterior=false
if docker image inspect "$IMAGEN:latest" >/dev/null 2>&1; then
  docker tag "$IMAGEN:latest" "$IMAGEN:anterior"
  hay_anterior=true
fi

registrar "Construyendo la imagen nueva (la versión actual sigue en línea)…"
if ! docker compose build app; then
  registrar "FALLÓ la construcción. La versión actual sigue en línea sin cambios."
  $hay_anterior && docker tag "$IMAGEN:anterior" "$IMAGEN:latest"
  exit 1
fi

registrar "Prueba de humo de la imagen nueva…"
limpiar_prueba
docker run -d --name "$PRUEBA" --network none "$IMAGEN:latest" >/dev/null
if ! esperar_sano "$PRUEBA" 240; then
  registrar "FALLÓ la prueba de humo: $(ultima_salud "$PRUEBA")"
  docker logs --tail 40 "$PRUEBA" 2>&1 | sed 's/^/    /' || true
  $hay_anterior && docker tag "$IMAGEN:anterior" "$IMAGEN:latest"
  registrar "Cancelado. La versión actual sigue en línea sin cambios."
  exit 1
fi
limpiar_prueba
registrar "Prueba de humo correcta. Cambiando a la versión nueva…"

docker compose up -d --no-build || registrar "docker compose up terminó con error; se revisa la salud…"
id=$(contenedor_app)
if esperar_sano "$id" 300; then
  registrar "Versión nueva en línea y sana."
  docker image prune -f >/dev/null 2>&1 || true
  exit 0
fi

registrar "La versión nueva NO salió sana con los datos reales: $(ultima_salud "$id")"
docker compose logs --tail 60 app 2>&1 | sed 's/^/    /' || true
if $hay_anterior; then
  registrar "Regresando a la versión anterior…"
  docker tag "$IMAGEN:anterior" "$IMAGEN:latest"
  docker compose up -d --no-build --force-recreate app || true
  if esperar_sano "$(contenedor_app)" 300; then
    registrar "Versión anterior restaurada y sana. Revisa el error antes de volver a intentar."
  else
    registrar "ATENCIÓN: la versión anterior tampoco salió sana. Revisa docker compose logs app."
  fi
fi
exit 1
