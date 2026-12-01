### Archivos, directorios y enlaces en Linux
Manipula jerarquías de directorios, enlaces simbólicos/duros y empaquetado tar/gzip.

#### Comandos clave
```bash
mkdir -p /opt/lab1/{docs,logs,configs}
echo 'NetworkStudio Linux' > /opt/lab1/docs/info.txt
ln -s /opt/lab1/docs/info.txt /opt/lab1/info.link
tar -czf /tmp/lab1.tar.gz /opt/lab1
```
