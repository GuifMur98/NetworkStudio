### Usuarios, grupos, sudo y envejecimiento de claves
Configura políticas de rotación chage (-M 90 -W 7) y privilegios sudo sin contraseña para grupos.

#### Comandos clave
```bash
sudo groupadd -f netadmins
sudo useradd -m ana 2>/dev/null || true
echo '%netadmins ALL=(ALL) NOPASSWD: ALL' | sudo tee /etc/sudoers.d/netadmins
sudo chmod 440 /etc/sudoers.d/netadmins
sudo chage -M 90 -W 7 ana
```
