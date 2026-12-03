```bash
# En SSH-SRV
sudo apt-get update && sudo apt-get install -y fail2ban
sudo tee /etc/fail2ban/jail.local << 'EOF'
[sshd]
enabled = true
maxretry = 3
findtime = 300
bantime = 600
EOF
sudo sed -i 's/^#*PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config
sudo systemctl restart fail2ban ssh
sudo fail2ban-client status sshd
```
