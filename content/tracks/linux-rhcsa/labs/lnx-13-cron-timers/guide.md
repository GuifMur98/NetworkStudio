### Tareas programadas: cron, at y systemd timers
Programa ejecuciones periódicas mediante crontab/cron.d y temporizadores nativos systemd.

#### Comandos clave
```bash
echo '30 2 * * * root /usr/bin/date >> /var/log/ns_cron.log' | sudo tee /etc/cron.d/ns_backup
```
