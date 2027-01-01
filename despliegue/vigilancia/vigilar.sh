#!/usr/bin/env bash
# Vigilante: cron lo corre cada minuto. Docker reinicia la app si el proceso muere
# (restart: unless-stopped), pero NO si sigue vivo y deja de responder. Este script reinicia
# la app cuando el HEALTHCHECK la marca "unhealthy" (3 fallas seguidas de /api/salud).
# Para no entrar en un ciclo de reinicios (p. ej. disco lleno), hace máximo 3 por hora y luego
# solo lo anota en la bitácora; el monitoreo externo avisa por su lado.
source "$(dirname "$0")/comun.sh"

# Si hay un despliegue o un respaldo en curso, no se toca nada.
exec 9>"$CANDADO"
flock -n 9 || exit 0

REGISTRO_REINICIOS="${REGISTRO_REINICIOS:-/var/lib/ieureka-reinicios}"
MAX_POR_HORA=3

id=$(contenedor_app)
# Sin contenedor o detenido a mano: no se interviene (unless-stopped respeta un alto manual).
[ -n "$id" ] || exit 0
[ "$(docker inspect -f '{{.State.Running}}' "$id")" = "true" ] || exit 0
[ "$(estado_salud "$id")" = "unhealthy" ] || exit 0

ahora=$(date +%s)
touch "$REGISTRO_REINICIOS"
recientes=$(awk -v l=$((ahora - 3600)) '$1 >= l' "$REGISTRO_REINICIOS" | wc -l)
if [ "$recientes" -ge "$MAX_POR_HORA" ]; then
  # Se anota una vez cada 15 minutos para no llenar la bitácora.
  if [ $((ahora / 60 % 15)) -eq 0 ]; then
    registrar "La app sigue sin responder y ya se reinició $recientes veces en la última hora; no se reinicia más. Revisa: docker compose logs app. Último chequeo: $(ultima_salud "$id")"
  fi
  exit 0
fi

registrar "App enferma o sin responder ($(ultima_salud "$id")). Reiniciando…"
docker compose logs --tail 30 app 2>&1 | sed 's/^/    /' >>"$BITACORA" 2>/dev/null || true
echo "$ahora" >>"$REGISTRO_REINICIOS"
tail -n 50 "$REGISTRO_REINICIOS" >"$REGISTRO_REINICIOS.tmp" && mv "$REGISTRO_REINICIOS.tmp" "$REGISTRO_REINICIOS"
docker compose restart app
if esperar_sano "$(contenedor_app)" 240; then
  registrar "App reiniciada y sana."
else
  registrar "Tras el reinicio la app sigue sin salir sana: $(ultima_salud "$(contenedor_app)")"
fi
