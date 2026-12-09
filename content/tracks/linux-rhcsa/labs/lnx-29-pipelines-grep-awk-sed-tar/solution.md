### Pipelines de Extracción y Respaldo en `LNX-PIPE`
```bash
awk -F: '$3 >= 1000 {print $1}' /etc/passwd > /tmp/users_uid1000.txt
sudo find /etc -type f -name "*.conf" -size -50k > /tmp/small_confs.txt
sudo tar -cjvf /tmp/ssh-backup.tar.bz2 /etc/ssh
```

### Explicación Técnica y Verificación
- `awk -F:` divide cada línea de `/etc/passwd` por dos puntos e imprime los usuarios no de sistema (`UID >= 1000`) en `/tmp/users_uid1000.txt`.
- `find` recorre `/etc` filtrando archivos regulares (`-type f`) terminados en `.conf` con tamaño inferior a 50 KiB (`-size -50k`).
- `tar -cjvf` crea (`-c`) un respaldo comprimido con `bzip2` (`-j`) de `/etc/ssh`. Verifica con `tar -tjf /tmp/ssh-backup.tar.bz2` y `cat /tmp/users_uid1000.txt`.
