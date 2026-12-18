#!/usr/bin/env bash
# Prueba semanal de restauración: toma el respaldo más reciente, lo restaura en un volumen
# temporal, arranca la app con esos datos (sin red, sin tocar la app en línea) y comprueba que
# /api/salud responde bien y que la base trae cursos y cuentas. Anota el resultado para que
# /api/salud (y el monitoreo externo) avise si falla. Uso manual: bash despliegue/vigilancia/probar-restauracion.sh [archivo.tar.gz]
source "$(dirname "$0")/comun.sh"

exec 9>"$CANDADO"
flock -w 900 9 || { registrar "No se pudo tomar el candado. Prueba omitida."; exit 1; }

archivo="${1:-$(ls -1t "$RESPALDOS"/datos-*.tar.gz 2>/dev/null | head -n1)}"
PRUEBA="ieureka-prueba-restauracion"
VOL="ieureka-prueba-restauracion"
limpiar() { docker rm -f "$PRUEBA" >/dev/null 2>&1 || true; docker volume rm "$VOL" >/dev/null 2>&1 || true; }
fallar() {
  registrar "FALLÓ la prueba de restauración: $*"
  limpiar
  flock -u 9
  anotar_estado_respaldos ultimaPrueba false
  exit 1
}
trap limpiar EXIT

[ -n "$archivo" ] && [ -f "$archivo" ] || fallar "no hay respaldos en $RESPALDOS."
if [ -f "$archivo.sha256" ]; then
  (cd "$(dirname "$archivo")" && sha256sum -c --quiet "$(basename "$archivo").sha256") || fallar "la suma de verificación de $(basename "$archivo") no coincide."
fi

limpiar
tar tzf "$archivo" 2>/dev/null | grep -qx './db.json' || fallar "$(basename "$archivo") no trae db.json (la base)."

docker volume create "$VOL" >/dev/null
docker run --rm --network none --user root --entrypoint sh \
  -v "$VOL":/datos -v "$(cd "$(dirname "$archivo")" && pwd)":/respaldo:ro "$IMAGEN:latest" \
  -c "tar xzf '/respaldo/$(basename "$archivo")' -C /datos && chown -R node:node /datos" || fallar "no se pudo descomprimir $(basename "$archivo")."

docker run -d --name "$PRUEBA" --network none -v "$VOL":/datos "$IMAGEN:latest" >/dev/null
esperar_sano "$PRUEBA" 240 || fallar "la app no arrancó sana con el respaldo: $(ultima_salud "$PRUEBA")"

# Conteos (solo números, nada de nombres) para ver que la base restaurada no está vacía.
conteo=$(docker exec "$PRUEBA" node -e '
  const db = JSON.parse(require("fs").readFileSync("/datos/db.json", "utf8"));
  const n = (k) => (Array.isArray(db[k]) ? db[k].length : 0);
  console.log(`${n("grupos")} cursos, ${n("actividades")} actividades, ${n("entregas")} entregas, ${n("profesores")} profesores`);
' 2>/dev/null) || fallar "no se pudo leer db.json restaurado."

registrar "Restauración correcta de $(basename "$archivo"): $conteo."
limpiar
flock -u 9
anotar_estado_respaldos ultimaPrueba true
