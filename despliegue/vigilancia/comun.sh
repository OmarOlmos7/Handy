# Funciones compartidas por los scripts de vigilancia, despliegue y respaldo.
# Se cargan con: source "$(dirname "$0")/comun.sh"
set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$RAIZ"

IMAGEN="ieureka-app"
VOLUMEN_DATOS="retroalimenta_datos"
RESPALDOS="${RESPALDOS:-/opt/respaldos}"
BITACORA="${BITACORA:-/var/log/ieureka.log}"
# Un solo cambio a la vez: el despliegue, el vigilante y los respaldos comparten este candado.
CANDADO="${CANDADO:-/var/lock/ieureka.lock}"

registrar() {
  local linea
  linea="$(date '+%F %T') [$(basename "$0" .sh)] $*"
  echo "$linea"
  { echo "$linea" >>"$BITACORA"; } 2>/dev/null || true
}

contenedor_app() { docker compose ps -q app 2>/dev/null | head -n1; }

estado_salud() { docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}sin-healthcheck{{end}}' "$1" 2>/dev/null || echo "no-existe"; }

# Espera a que el contenedor salga "healthy". 0 = sano; 1 = enfermo, detenido o se acabó el tiempo.
esperar_sano() {
  local id="$1" limite="${2:-240}" inicio estado
  inicio=$(date +%s)
  while :; do
    estado=$(estado_salud "$id")
    case "$estado" in
      healthy) return 0 ;;
      unhealthy | no-existe) return 1 ;;
    esac
    if [ "$(docker inspect -f '{{.State.Running}}' "$id" 2>/dev/null)" != "true" ]; then return 1; fi
    if [ $(($(date +%s) - inicio)) -ge "$limite" ]; then return 1; fi
    sleep 3
  done
}

# Última salida del HEALTHCHECK, para la bitácora.
ultima_salud() {
  if [ "$(docker inspect -f '{{.State.Running}}' "$1" 2>/dev/null)" = "false" ] || [ "$(docker inspect -f '{{.State.Restarting}}' "$1" 2>/dev/null)" = "true" ]; then
    echo "el proceso se detuvo (código $(docker inspect -f '{{.State.ExitCode}}' "$1"))"
  else
    docker inspect -f '{{if .State.Health}}{{range .State.Health.Log}}{{.Output}}{{end}}{{end}}' "$1" 2>/dev/null | tail -n 3 | tr '\n' ' '
  fi
}

# Escribe la fecha de un respaldo o de una prueba en el volumen de datos, para que /api/salud
# (y con él el monitoreo externo) avise si se atrasan. Campo: ultimoRespaldo | ultimaPrueba.
anotar_estado_respaldos() {
  local campo="$1" ok="${2:-true}" id
  id=$(contenedor_app)
  [ -n "$id" ] || return 0
  docker exec -i -e CAMPO="$campo" -e OK="$ok" "$id" node -e '
    const fs = require("fs"), ruta = (process.env.DATA_DIR || "/datos") + "/.estado-respaldos.json";
    let e = {}; try { e = JSON.parse(fs.readFileSync(ruta, "utf8")); } catch {}
    e[process.env.CAMPO] = new Date().toISOString();
    if (process.env.CAMPO === "ultimaPrueba") e.pruebaOk = process.env.OK === "true";
    fs.writeFileSync(ruta, JSON.stringify(e, null, 2), { mode: 0o644 });
  ' || registrar "No se pudo anotar $campo en el volumen de datos."
}

# ¿El respaldo trae la base? Se lee la lista completa con awk: con `grep -q` el grep sale al primer
# acierto, tar muere por SIGPIPE y, con pipefail, la comprobación fallaba en respaldos grandes.
trae_base() { tar tzf "$1" 2>/dev/null | awk '$0 == "./db.json" || $0 == "db.json" { e = 1 } END { exit !e }'; }
