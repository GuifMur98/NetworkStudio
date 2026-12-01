### Procesado de texto: grep, sed, awk y pipelines
Extrae métricas de logs con grep extendido, reemplaza cadenas con sed y formatea columnas con awk.

#### Comandos clave
```bash
printf '203.0.113.5 FAILED ssh\n10.0.0.2 OK ssh\n203.0.113.5 FAILED ssh\n' > /tmp/access.log
grep 'FAILED' /tmp/access.log > /tmp/errores.txt
awk '{print $1}' /tmp/errores.txt | sort -u > /tmp/ips_unicas.txt
```
