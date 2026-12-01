### Scripts de shell para automatización RHCSA
Implementa scripts idempotentes con validación de parámetros ($#), exit codes y logging logger.

#### Comandos clave
```bash
sudo tee /usr/local/bin/audit_rhcsa.sh >/dev/null <<'EOF'
#!/bin/bash
[ $# -lt 1 ] && { echo "Uso: $0 <servicio>"; exit 1; }
logger -t rhcsa "Auditando servicio $1"
systemctl is-active "$1" || exit 2
EOF
sudo chmod +x /usr/local/bin/audit_rhcsa.sh
```
