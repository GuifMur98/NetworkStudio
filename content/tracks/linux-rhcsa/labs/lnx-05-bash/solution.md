# Solución — Scripting en Bash: condicionales, bucles y argumentos

## Comandos completos (`SRV1`)

```bash
sudo tee /usr/local/bin/check_net.sh >/dev/null <<'EOF'
#!/bin/bash
TARGETS="${*:-127.0.0.1 localhost}"
STATUS=0

for ip in $TARGETS; do
  if ping -c 1 -W 1 "$ip" >/dev/null 2>&1; then
    echo "$ip UP"
  else
    echo "$ip DOWN"
    STATUS=1
  fi
done

exit "$STATUS"
EOF
sudo chmod +x /usr/local/bin/check_net.sh
```

## Explicación técnica
- `sudo tee /usr/local/bin/check_net.sh >/dev/null <<'EOF'` crea el script en una ruta del `$PATH` administrativo usando comillas en `'EOF'` para proteger variables como `$TARGETS` y `$ip` durante la escritura.
- `TARGETS="${*:-127.0.0.1 localhost}"` acepta objetivos opcionales por línea de comandos (`$*`) y utiliza `127.0.0.1 localhost` como respaldo si no se pasan argumentos.
- El bloque `if ping -c 1 -W 1 "$ip" >/dev/null 2>&1` envía un único paquete ICMP con *timeout* de 1 segundo, descarta salida estándar y errores, y evalúa el código de retorno de `ping`. Si algún destino falla, `STATUS` cambia a `1` y el script devuelve ese estado con `exit "$STATUS"`.
- `sudo chmod +x` habilita el bit de ejecución requerido para invocar el script directamente.

## Verificación esperada
```bash
test -x /usr/local/bin/check_net.sh && head -n 1 /usr/local/bin/check_net.sh
# #!/bin/bash

/usr/local/bin/check_net.sh
# 127.0.0.1 UP
# localhost UP
echo $?
# 0
```
