### Scripting en Bash: condicionales, bucles y argumentos
Desarrolla un script ejecutable en Bash que valide conectividad ICMP contra múltiples gateways.

#### Comandos clave
```bash
sudo tee /usr/local/bin/check_net.sh >/dev/null <<'EOF'
#!/bin/bash
for ip in 127.0.0.1 localhost; do
  ping -c 1 -W 1 "$ip" >/dev/null && echo "$ip UP" || echo "$ip DOWN"
done
EOF
sudo chmod +x /usr/local/bin/check_net.sh
```
