### Permisos, bits especiales (SUID/SGID/Sticky) y ACL
Configura carpetas colaborativas con bit SGID (2770), Sticky Bit (1777) y ACLs POSIX con setfacl.

#### Comandos clave
```bash
sudo mkdir -p /srv/proyecto
sudo chmod 2770 /srv/proyecto
sudo setfacl -m u:ubuntu:rwx /srv/proyecto
```
