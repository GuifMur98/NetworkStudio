# Solución — Permisos, bits especiales (SUID/SGID/Sticky) y ACL

## Comandos completos (`SRV1`)

```bash
sudo mkdir -p /srv/proyecto
sudo chmod 2770 /srv/proyecto
sudo setfacl -m u:ubuntu:rwx /srv/proyecto
```

*(Opcional para heredar la ACL automáticamente en nuevos archivos y subcarpetas dentro de `/srv/proyecto`)*:
```bash
sudo setfacl -m d:u:ubuntu:rwx /srv/proyecto
```

## Explicación técnica
- `sudo chmod 2770 /srv/proyecto` activa el cuarto dígito octal `2` (SGID sobre directorio) y establece `rwxrws---`. Gracias a SGID, cualquier archivo creado allí heredará el grupo propietario de `/srv/proyecto`, facilitando la colaboración entre integrantes de un mismo equipo.
- `sudo setfacl -m u:ubuntu:rwx /srv/proyecto` modifica (`-m`) la ACL POSIX del directorio agregando una regla específica para el usuario `ubuntu` sin alterar la pertenencia de propietario/grupo estándar ni abrir permisos a `others`.
- `setfacl` actualiza también automáticamente el campo `mask::rwx` para asegurar que los permisos efectivos otorgados a `ubuntu` no queden recortados.

## Verificación esperada
```bash
stat -c '%a' /srv/proyecto
# 2770

getfacl /srv/proyecto
# # file: srv/proyecto
# # owner: root
# # group: root
# # flags: -s-
# user::rwx
# user:ubuntu:rwx
# group::rwx
# mask::rwx
# other::---
```
