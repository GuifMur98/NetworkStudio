# Solución — Logs persistentes: journald y rsyslog

## Comandos completos (`SRV1`)

```bash
sudo mkdir -p /var/log/journal /etc/systemd/journald.conf.d
sudo tee /etc/systemd/journald.conf.d/99-persistent.conf >/dev/null <<'EOF'
[Journal]
Storage=persistent
EOF

echo 'local4.* /var/log/netstudio.log' | sudo tee /etc/rsyslog.d/90-local4.conf >/dev/null
sudo systemctl restart systemd-journald
sudo systemctl restart rsyslog 2>/dev/null || true
logger -p local4.info "Prueba de log local4"
```

## Explicación técnica
- Crear un archivo *drop-in* `/etc/systemd/journald.conf.d/99-persistent.conf` con `Storage=persistent` junto con el directorio `/var/log/journal` instruye a `systemd-journald` a migrar los registros binarios desde `/run/log/journal` hacia almacenamiento permanente en disco, evitando editar el archivo base y facilitando actualizaciones de paquetes.
- La regla `local4.* /var/log/netstudio.log` en `/etc/rsyslog.d/90-local4.conf` indica a `rsyslog` capturar todas las severidades (`*`) de la *facility* reservada `local4` y escribirlas en texto plano en `/var/log/netstudio.log`.
- Reiniciar ambos servicios aplica los cambios sin interrumpir el sistema, y `logger -p local4.info` genera un evento de prueba verificable de inmediato.

## Verificación esperada
```bash
cat /etc/rsyslog.d/90-local4.conf
# local4.* /var/log/netstudio.log

journalctl --disk-usage
# Archived and active journals take up ... in the file system.
```
