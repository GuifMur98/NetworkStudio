```bash
sudo systemctl enable --now firewalld 2>/dev/null || true
sudo firewall-cmd --permanent --add-service=http --add-service=ssh
sudo firewall-cmd --reload
```
