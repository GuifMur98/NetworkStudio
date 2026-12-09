# Solución — Tareas programadas: cron, at y systemd timers

## Comandos completos (`SRV1`)

```bash
echo '30 2 * * * root /usr/bin/date >> /var/log/ns_cron.log' | sudo tee /etc/cron.d/ns_backup >/dev/null
sudo chmod 0644 /etc/cron.d/ns_backup
sudo systemctl enable --now cron 2>/dev/null || sudo systemctl enable --now crond 2>/dev/null || true
```

## Explicación técnica
- En `/etc/cron.d/`, cada archivo sigue la sintaxis de crontab del sistema: `minuto (30)` `hora (2)` `día del mes (*)` `mes (*)` `día de la semana (*)` `usuario (root)` `comando`. Así la orden se lanzará diariamente a las 02:30 horas con privilegios de `root`.
- Se especifican rutas absolutas (`/usr/bin/date` y `/var/log/ns_cron.log`) porque `cron` ejecuta los trabajos con un entorno mínimo y un `$PATH` reducido (`/usr/bin:/bin`).
- El modo `0644` y la propiedad `root:root` son requisito estricto del demonio `cron`, que ignora archivos en `/etc/cron.d/` modificables por grupo u otros usuarios (`chmod 666` o `777`) o con puntos en el nombre en versiones estrictas.

## Verificación esperada
```bash
cat /etc/cron.d/ns_backup
# 30 2 * * * root /usr/bin/date >> /var/log/ns_cron.log

ls -l /etc/cron.d/ns_backup
# -rw-r--r-- 1 root root 55 ... /etc/cron.d/ns_backup
```
