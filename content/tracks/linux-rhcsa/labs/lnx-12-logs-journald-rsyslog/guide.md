### Logs persistentes: journald y rsyslog
Configura almacenamiento persistente para systemd-journald y reglas rsyslog por facility.

#### Comandos clave
```bash
sudo mkdir -p /var/log/journal
echo 'local4.* /var/log/netstudio.log' | sudo tee /etc/rsyslog.d/90-local4.conf
sudo systemctl restart systemd-journald rsyslog 2>/dev/null || true
```
