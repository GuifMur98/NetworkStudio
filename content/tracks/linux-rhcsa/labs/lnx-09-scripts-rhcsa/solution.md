# Solución — Scripts de shell para automatización RHCSA

## Comandos completos (`SRV1`)

```bash
sudo tee /usr/local/bin/audit_rhcsa.sh >/dev/null <<'EOF'
#!/bin/bash
if [ $# -lt 1 ]; then
  echo "Uso: $0 <servicio>" >&2
  exit 1
fi

SERVICE="$1"
logger -t rhcsa "Auditando servicio $SERVICE"

if systemctl is-active --quiet "$SERVICE"; then
  echo "Servicio $SERVICE: activo"
  exit 0
else
  logger -t rhcsa -p user.warning "Servicio $SERVICE inactivo o inexistente"
  echo "Servicio $SERVICE: inactivo" >&2
  exit 2
fi
EOF
sudo chmod +x /usr/local/bin/audit_rhcsa.sh
```

## Explicación técnica
- La guarda `if [ $# -lt 1 ]` comprueba el número de argumentos antes de continuar; si falta `$1`, envía el mensaje de uso a `stderr` (`>&2`) y termina con `exit 1`, evitando comportamientos ambiguos sobre variables vacías.
- `logger -t rhcsa` envía una entrada estructurada al demonio de registros del sistema (`journald`/`rsyslog`) con la etiqueta `rhcsa`, facilitando auditorías posteriores con `journalctl -t rhcsa`.
- `systemctl is-active --quiet "$SERVICE"` retorna `0` si la unidad está activa y un código distinto de cero en caso contrario, permitiendo al script devolver `exit 0` o `exit 2` de manera determinista e idempotente.

## Verificación esperada
```bash
test -x /usr/local/bin/audit_rhcsa.sh && grep -q logger /usr/local/bin/audit_rhcsa.sh && echo PASS
# PASS

/usr/local/bin/audit_rhcsa.sh ssh
# Servicio ssh: activo

journalctl -t rhcsa -n 2 --no-pager
# ... rhcsa[...]: Auditando servicio ssh
```
