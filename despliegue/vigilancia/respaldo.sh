#!/usr/bin/env bash
# Respaldo diario del volumen de datos (base, fotos, archivos) en $RESPALDOS (/opt/respaldos).
# Cron lo corre cada noche. Conserva $RETENER_DIAS días (14 por omisión), comprueba que el
# archivo se pueda leer completo y anota la fecha para que /api/salud avise si se atrasa.
# Para tener copia fuera del VPS: activa los respaldos de hPanel y descarga de vez en cuando
# (scp root@IP:/opt/respaldos/datos-*.tar.gz .).
source "$(dirname "$0")/comun.sh"
RETENER_DIAS="${RETENER_DIAS:-14}"

exec 9>"$CANDADO"
flock -w 900 9 || { registrar "No se pudo tomar el candado (¿despliegue en curso?). Respaldo omitido."; exit 1; }

docker volume inspect "$VOLUMEN_DATOS" >/dev/null 2>&1 || { registrar "No existe el volumen $VOLUMEN_DATOS."; exit 1; }
docker image inspect "$IMAGEN:latest" >/dev/null 2>&1 || { registrar "No existe la imagen $IMAGEN:latest."; exit 1; }
mkdir -p "$RESPALDOS" && chmod 700 "$RESPALDOS"

nombre="datos-$(date +%F_%H%M).tar.gz"
temporal="$RESPALDOS/.$nombre.parcial"
# Se usa la imagen de la app (ya está en el VPS) para no descargar otra. db.json se escribe con
# renombrado atómico, así que la copia siempre trae una versión completa de la base.
if ! docker run --rm --network none --user root --entrypoint tar \
  -v "$VOLUMEN_DATOS":/datos:ro -v "$RESPALDOS":/respaldo \
  "$IMAGEN:latest" czf "/respaldo/.$nombre.parcial" -C /datos . ; then
  rm -f "$temporal"
  registrar "FALLÓ el respaldo."
  exit 1
fi
# Comprobación: el archivo se lee completo y, si trae base, es JSON válido.
if ! tar tzf "$temporal" >/dev/null; then
  rm -f "$temporal"
  registrar "FALLÓ el respaldo: el archivo salió dañado."
  exit 1
fi
if tar tzf "$temporal" | grep -qx './db.json'; then
  if ! tar xzOf "$temporal" ./db.json | python3 -c 'import json,sys; json.load(sys.stdin)'; then
    rm -f "$temporal"
    registrar "FALLÓ el respaldo: db.json no es JSON válido. No se reemplazan los respaldos anteriores."
    exit 1
  fi
else
  registrar "Aviso: el respaldo no trae db.json (¿instalación nueva sin uso todavía?)."
fi
mv "$temporal" "$RESPALDOS/$nombre"
chmod 600 "$RESPALDOS/$nombre"
(cd "$RESPALDOS" && sha256sum "$nombre" >"$nombre.sha256")

# Se borran los de más de RETENER_DIAS días, pero siempre quedan al menos los 3 más recientes.
mapfile -t todos < <(ls -1t "$RESPALDOS"/datos-*.tar.gz 2>/dev/null)
for ((i = 3; i < ${#todos[@]}; i++)); do
  if [ -n "$(find "${todos[$i]}" -mtime +"$RETENER_DIAS" 2>/dev/null)" ]; then
    rm -f "${todos[$i]}" "${todos[$i]}.sha256"
  fi
done

registrar "Respaldo listo: $nombre ($(du -h "$RESPALDOS/$nombre" | cut -f1)). Hay ${#todos[@]} en $RESPALDOS."
anotar_estado_respaldos ultimoRespaldo
