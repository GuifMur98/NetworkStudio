# Solución — Herramientas esenciales, find y redirección I/O

## Comandos completos (`SRV1`)

```bash
find /etc -maxdepth 2 -type f 2>/dev/null | tee /tmp/etc_files.txt | wc -l
```

*(Opcional si deseas filtrar archivos modificados en los últimos días y empaquetarlos con `xz`)*:
```bash
find /etc -type f -mtime -7 2>/dev/null | tee /tmp/etc_recent.txt | wc -l
sudo tar -cJf /tmp/etc_backup.tar.xz -T /tmp/etc_files.txt 2>/dev/null
```

## Explicación técnica
- `find /etc -maxdepth 2 -type f` recorre `/etc` hasta dos niveles de profundidad buscando exclusivamente archivos regulares (`-type f`).
- `2>/dev/null` redirige el descriptor de archivo `2` (`stderr`) al dispositivo nulo, suprimiendo mensajes `Permission denied` en subdirectorios restringidos como `/etc/ssl/private` o `/etc/polkit-1` cuando se ejecuta como usuario sin privilegios.
- `| tee /tmp/etc_files.txt` guarda una copia exacta de la salida estándar en `/tmp/etc_files.txt` y al mismo tiempo la envía al siguiente comando del *pipeline* (`wc -l`) para mostrar en pantalla cuántos archivos se encontraron.

## Verificación esperada
```bash
test -s /tmp/etc_files.txt && echo OK
# OK

head -n 5 /tmp/etc_files.txt
# /etc/hosts
# /etc/passwd
# /etc/group
# /etc/fstab
# /etc/resolv.conf
```
