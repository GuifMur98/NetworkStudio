```bash
echo '30 2 * * * root /usr/bin/date >> /var/log/ns_cron.log' | sudo tee /etc/cron.d/ns_backup
```
