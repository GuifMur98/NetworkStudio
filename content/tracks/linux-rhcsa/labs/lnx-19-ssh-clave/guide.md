### Acceso remoto: SSH por clave pública y SSH Agent
Configura autenticación sin contraseña mediante llave Ed25519 en authorized_keys y hardening sshd.

#### Comandos clave
```bash
mkdir -p ~/.ssh && chmod 700 ~/.ssh
ssh-keygen -t ed25519 -N '' -f ~/.ssh/id_ed25519
cat ~/.ssh/id_ed25519.pub >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
```
