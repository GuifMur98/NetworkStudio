# Solución — Archivos, directorios y enlaces en Linux

## Comandos completos (`SRV1`)

```bash
sudo mkdir -p /opt/lab1/{docs,logs,configs}
echo 'NetworkStudio Linux' | sudo tee /opt/lab1/docs/info.txt >/dev/null
sudo ln -s /opt/lab1/docs/info.txt /opt/lab1/info.link
sudo tar -czf /tmp/lab1.tar.gz /opt/lab1
```

## Explicación técnica
- `mkdir -p /opt/lab1/{docs,logs,configs}` aprovecha la expansión de llaves (*brace expansion*) de Bash y la opción `-p` (*parents*) para crear toda la jerarquía de forma atómica sin fallar si algún directorio padre ya existe. Como `/opt` es propiedad de `root`, se antepone `sudo`.
- `ln -s /opt/lab1/docs/info.txt /opt/lab1/info.link` crea un enlace simbólico con ruta absoluta, garantizando que el puntero resuelva correctamente sin importar desde qué directorio de trabajo se consulte `/opt/lab1/info.link`.
- `tar -czf /tmp/lab1.tar.gz /opt/lab1` archiva recursivamente (`-c`), comprime con `gzip` (`-z`) y escribe en `/tmp/lab1.tar.gz` (`-f`), conservando permisos y enlaces simbólicos tal cual.

## Verificación esperada
```bash
test -L /opt/lab1/info.link && echo OK_LINK
# OK_LINK

ls -lh /tmp/lab1.tar.gz
# -rw-r--r-- 1 root root 256 ... /tmp/lab1.tar.gz

tar -tzf /tmp/lab1.tar.gz
# opt/lab1/
# opt/lab1/docs/
# opt/lab1/docs/info.txt
# opt/lab1/info.link
```
