### Herramientas esenciales, find y redirección I/O
Domina stdout/stderr (>, 2>&1, tee), búsquedas por tamaño/usuario con find y archivado tar.xz.

#### Comandos clave
```bash
find /etc -maxdepth 2 -type f 2>/dev/null | tee /tmp/etc_files.txt | wc -l
```
