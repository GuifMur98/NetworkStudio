# Solución — Usuarios, grupos, sudo y envejecimiento de claves

## Comandos completos (`SRV1`)

```bash
sudo groupadd -f netadmins
id ana >/dev/null 2>&1 || sudo useradd -m -s /bin/bash ana
echo '%netadmins ALL=(ALL) NOPASSWD: ALL' | sudo tee /etc/sudoers.d/netadmins >/dev/null
sudo chmod 0440 /etc/sudoers.d/netadmins
sudo visudo -cf /etc/sudoers.d/netadmins
sudo chage -M 90 -W 7 ana
```

## Explicación técnica
- `sudo groupadd -f netadmins` crea el grupo `netadmins` de forma idempotente (`-f` evita errores si ya existe) y garantiza la presencia de la cuenta `ana`.
- La regla `%netadmins ALL=(ALL) NOPASSWD: ALL` en `/etc/sudoers.d/netadmins` autoriza a cualquier miembro del grupo `netadmins` (prefijo `%`) a ejecutar comandos como cualquier usuario (`(ALL)`) desde cualquier host (`ALL`) sin solicitar contraseña.
- `sudo chmod 0440` y `sudo visudo -cf /etc/sudoers.d/netadmins` aseguran que `sudo` acepte el archivo modular y que no existan errores de sintaxis que impidan escalar privilegios.
- `sudo chage -M 90 -W 7 ana` actualiza el quinto y sexto campo de `/etc/shadow` para `ana`, fijando 90 días de validez máxima de contraseña y 7 días de aviso previo.

## Verificación esperada
```bash
sudo cat /etc/sudoers.d/netadmins
# %netadmins ALL=(ALL) NOPASSWD: ALL

sudo chage -l ana
# Maximum number of days between password change : 90
# Number of days of warning before password expires : 7
```
