#!/usr/bin/env bash
# Instala en el VPS (una sola vez, como root) la vigilancia y los respaldos automáticos:
#   cd /opt/retroalimenta && bash despliegue/vigilancia/instalar.sh
# Se puede volver a correr sin problema (por ejemplo, después de actualizar estos archivos).
source "$(dirname "$0")/comun.sh"
[ "$(id -u)" -eq 0 ] || { echo "Córrelo como root."; exit 1; }

# Docker arranca solo al encender el VPS; con restart: unless-stopped la app y Caddy también.
systemctl enable --now docker >/dev/null 2>&1 || true

mkdir -p "$RESPALDOS" && chmod 700 "$RESPALDOS"
touch "$BITACORA" && chmod 640 "$BITACORA"

# Tareas programadas. La hora del VPS suele ser UTC: 09:30 UTC = 3:30 a. m. en el centro de México.
cat >/etc/cron.d/ieureka <<CRON
# iEureka eskola: vigilancia y respaldos (instalado por despliegue/vigilancia/instalar.sh)
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
# Cada minuto: reinicia la app si el healthcheck la marca "unhealthy".
* * * * * root bash $RAIZ/despliegue/vigilancia/vigilar.sh >/dev/null 2>&1
# Diario: respaldo del volumen de datos.
30 9 * * * root bash $RAIZ/despliegue/vigilancia/respaldo.sh >/dev/null 2>&1
# Domingos: prueba de restauración del respaldo más reciente.
30 10 * * 0 root bash $RAIZ/despliegue/vigilancia/probar-restauracion.sh >/dev/null 2>&1
CRON
chmod 644 /etc/cron.d/ieureka

# Rotación de la bitácora propia (los registros de Docker ya rotan desde docker-compose.yml).
cat >/etc/logrotate.d/ieureka <<ROT
$BITACORA {
  weekly
  rotate 8
  compress
  missingok
  notifempty
  create 640 root root
}
ROT

# Límite global para registros de contenedores creados fuera de docker-compose.yml.
if [ ! -f /etc/docker/daemon.json ]; then
  echo '{ "log-driver": "json-file", "log-opts": { "max-size": "20m", "max-file": "5" } }' >/etc/docker/daemon.json
  echo "Se creó /etc/docker/daemon.json con rotación de registros (aplica a contenedores nuevos; no reinicia Docker)."
fi

registrar "Vigilancia instalada (cron, logrotate, respaldos en $RESPALDOS)."
echo
echo "Listo. Ahora se hace el primer respaldo y su prueba de restauración:"
bash "$RAIZ/despliegue/vigilancia/respaldo.sh" && bash "$RAIZ/despliegue/vigilancia/probar-restauracion.sh"
echo
echo "Bitácora: tail -n 30 $BITACORA"
