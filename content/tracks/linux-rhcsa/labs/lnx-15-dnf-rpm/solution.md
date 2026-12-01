```bash
sudo apt-get update -y >/dev/null 2>&1 || true
sudo apt-get install -y tcpdump curl >/dev/null 2>&1 || sudo dnf install -y tcpdump curl >/dev/null 2>&1 || true
```
