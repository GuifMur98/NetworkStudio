# Solución — Servicios systemd y targets de arranque

## Comandos completos (`SRV1`)

```bash
sudo tee /etc/systemd/system/ns-heartbeat.service >/dev/null <<'EOF'
[Unit]
Description=NetworkStudio Heartbeat
After=network.target

[Service]
Type=oneshot
ExecStart=/bin/echo "Heartbeat OK"
RemainAfterExit=yes

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable --now ns-heartbeat.service
systemctl get-default
```

## Explicación técnica
- Los archivos creados por el administrador se almacenan en `/etc/systemd/system/`, directorio que tiene máxima prioridad sobre `/lib/systemd/system/` (unidades de paquetes).
- La sección `[Install]` con `WantedBy=multi-user.target` permite que `systemctl enable` cree un enlace simbólico en `/etc/systemd/system/multi-user.target.wants/ns-heartbeat.service`, garantizando su arranque automático al iniciar en modo multiusuario.
- `systemctl daemon-reload` obliga a PID 1 (`systemd`) a reescanear el árbol de unidades, y `enable --now` combina el registro en el arranque con la ejecución inmediata.

## Verificación esperada
```bash
systemctl is-enabled ns-heartbeat.service
# enabled

systemctl get-default
# multi-user.target

systemctl status ns-heartbeat.service --no-pager
# ● ns-heartbeat.service - NetworkStudio Heartbeat
#      Loaded: loaded (/etc/systemd/system/ns-heartbeat.service; enabled)
#      Active: active (exited)
```
