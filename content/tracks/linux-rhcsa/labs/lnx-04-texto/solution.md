# Solución — Procesado de texto: grep, sed, awk y pipelines

## Comandos completos (`SRV1`)

```bash
printf '203.0.113.5 FAILED ssh\n10.0.0.2 OK ssh\n203.0.113.5 FAILED ssh\n198.51.100.14 FAILED ssh\n' > /tmp/access.log
grep 'FAILED' /tmp/access.log > /tmp/errores.txt
awk '{print $1}' /tmp/errores.txt | sort -u > /tmp/ips_unicas.txt
```

## Explicación técnica
- `printf` genera un archivo de prueba estructurado en columnas separadas por espacios (`/tmp/access.log`) con múltiples intentos fallidos (`FAILED`) y una entrada exitosa (`OK`).
- `grep 'FAILED' /tmp/access.log > /tmp/errores.txt` filtra exclusivamente las líneas coincidentes y redirige `stdout` al archivo `/tmp/errores.txt`.
- `awk '{print $1}' /tmp/errores.txt | sort -u > /tmp/ips_unicas.txt` toma el primer campo de cada línea (`$1`, correspondiente a la IP) y lo canaliza hacia `sort -u`, que ordena lexicográficamente las direcciones y suprime repeticiones en una sola pasada eficiente.

## Verificación esperada
```bash
test -f /tmp/errores.txt && echo FOUND
# FOUND

test -f /tmp/ips_unicas.txt && echo FOUND
# FOUND

cat /tmp/ips_unicas.txt
# 198.51.100.14
# 203.0.113.5
```
