```bash
sudo mkdir -p /var/log/journal
echo 'local4.* /var/log/netstudio.log' | sudo tee /etc/rsyslog.d/90-local4.conf
sudo systemctl restart systemd-journald rsyslog 2>/dev/null || true
```
