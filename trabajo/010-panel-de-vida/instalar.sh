#!/usr/bin/env bash
# Instala o actualiza el panel en una Raspberry Pi. Se puede ejecutar las veces que haga falta: los datos no se tocan.
# Ejecútalo con tu usuario normal, no con sudo. Pedirá la contraseña solo para instalar Node y crear el servicio.
set -euo pipefail

AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DESTINO="${PANEL_DESTINO:-$HOME/panel-de-vida}"
PUERTO="${PANEL_PUERTO:-8420}"
ZONA="${PANEL_ZONA:-Europe/Madrid}"
falla() { echo "No se ha instalado: $*" >&2; exit 1; }

[ "$(id -u)" -ne 0 ] || falla "ejecútalo sin sudo."
command -v systemctl >/dev/null || falla "este sistema no usa systemd. Hace falta Raspberry Pi OS o parecido."
[ -e "/usr/share/zoneinfo/$ZONA" ] || falla "no existe la zona horaria $ZONA."

mayor() { command -v node >/dev/null && node -p 'process.versions.node.split(".")[0]' || echo 0; }
if [ "$(mayor)" -lt 18 ]; then
  echo "Instalando Node…"
  sudo apt-get update -qq && sudo apt-get install -y nodejs
  [ "$(mayor)" -ge 18 ] || falla "el sistema trae un Node antiguo. Graba en la tarjeta la versión actual de Raspberry Pi OS y repite."
fi

# Los datos viven fuera de la copia de Git, para que nunca acaben subidos por error.
mkdir -p "$DESTINO/datos" && chmod 700 "$DESTINO" "$DESTINO/datos"
if [ "$AQUI" != "$DESTINO" ]; then
  rm -rf "$DESTINO/web.nuevo" && cp -R "$AQUI/web" "$DESTINO/web.nuevo"
  rm -rf "$DESTINO/web" && mv "$DESTINO/web.nuevo" "$DESTINO/web"
  cp "$AQUI/servidor.mjs" "$DESTINO/servidor.mjs"
fi

sudo tee /etc/systemd/system/panel-de-vida.service >/dev/null <<UNIDAD
[Unit]
Description=Panel de vida
After=network-online.target
Wants=network-online.target

[Service]
User=$(id -un)
WorkingDirectory=$DESTINO
ExecStart=$(command -v node) "$DESTINO/servidor.mjs"
Environment=TZ=$ZONA PANEL_PUERTO=$PUERTO
Restart=always
RestartSec=5
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=strict
ReadWritePaths="$DESTINO/datos"

[Install]
WantedBy=multi-user.target
UNIDAD
sudo systemctl daemon-reload
sudo systemctl enable panel-de-vida
sudo systemctl restart panel-de-vida

for _ in $(seq 30); do
  if curl -fsS -o /dev/null "http://127.0.0.1:$PUERTO/" 2>/dev/null; then
    echo
    echo "El panel está en marcha y arrancará solo cuando se encienda la Raspberry."
    echo "Tu clave: $(cat "$DESTINO/datos/clave")"
    echo "Falta llevarlo al iPhone. Sigue en el paso 3 de LEEME.md."
    exit 0
  fi
  sleep 1
done
falla "el panel no contesta. Mira por qué con: journalctl -u panel-de-vida -n 30"
