### Servicios systemd y targets de arranque
Crea una unidad systemd custom en /etc/systemd/system y gestiona default targets.

#### Comandos clave
```bash
sudo tee /etc/systemd/system/ns-heartbeat.service >/dev/null <<'EOF'
[Unit]
Description=NetworkStudio Heartbeat
[Service]
Type=oneshot
ExecStart=/bin/echo Heartbeat OK
[Install]
WantedBy=multi-user.target
EOF
sudo systemctl daemon-reload && sudo systemctl enable --now ns-heartbeat.service
```
