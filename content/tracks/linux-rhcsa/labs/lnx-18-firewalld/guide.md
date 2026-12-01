### Seguridad de red local con firewalld y rich rules
Permite tráfico HTTP/HTTPS/SSH selectivo en zonas de firewalld y bloquea escaneos por rich rule.

#### Comandos clave
```bash
sudo systemctl enable --now firewalld 2>/dev/null || true
sudo firewall-cmd --permanent --add-service=http --add-service=ssh
sudo firewall-cmd --reload
```
