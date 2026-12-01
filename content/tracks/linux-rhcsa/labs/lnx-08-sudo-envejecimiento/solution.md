```bash
sudo groupadd -f netadmins
sudo useradd -m ana 2>/dev/null || true
echo '%netadmins ALL=(ALL) NOPASSWD: ALL' | sudo tee /etc/sudoers.d/netadmins
sudo chmod 440 /etc/sudoers.d/netadmins
sudo chage -M 90 -W 7 ana
```
