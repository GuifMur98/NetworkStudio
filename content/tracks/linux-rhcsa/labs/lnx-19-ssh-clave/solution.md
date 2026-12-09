# Solución — Acceso remoto: SSH por clave pública y SSH Agent

## Comandos completos (`SRV1`)

```bash
mkdir -p ~/.ssh
chmod 700 ~/.ssh
ssh-keygen -t ed25519 -N '' -f ~/.ssh/id_ed25519
cat ~/.ssh/id_ed25519.pub >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
```

*(Para probar autenticación hacia `SRV2` tras asignarle `192.168.100.20/24`)*:
```bash
# ssh-copy-id -i ~/.ssh/id_ed25519.pub ubuntu@192.168.100.20
# ssh -i ~/.ssh/id_ed25519 ubuntu@192.168.100.20 hostname
```

## Explicación técnica
- `mkdir -p ~/.ssh && chmod 700 ~/.ssh` garantiza que únicamente el propietario pueda listar o modificar el contenido de la carpeta de configuración SSH.
- `ssh-keygen -t ed25519 -N '' -f ~/.ssh/id_ed25519` genera la clave privada `~/.ssh/id_ed25519` (creada automáticamente con permisos `600`) y la clave pública `~/.ssh/id_ed25519.pub`.
- Añadir `~/.ssh/id_ed25519.pub` a `~/.ssh/authorized_keys` y fijar `chmod 600 ~/.ssh/authorized_keys` cumple con `StrictModes yes` de `sshd`, permitiendo autenticación criptográfica sin contraseña (tanto en loopback como al replicarla en `SRV2`).

## Verificación esperada
```bash
stat -c '%a' ~/.ssh/authorized_keys
# 600

test -f ~/.ssh/id_ed25519.pub && echo KEY_OK
# KEY_OK

ssh -o StrictHostKeyChecking=accept-new ubuntu@127.0.0.1 whoami
# ubuntu
```
