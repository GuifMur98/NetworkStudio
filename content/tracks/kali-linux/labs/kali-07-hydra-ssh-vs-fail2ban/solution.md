# Solución — Fuerza Bruta SSH (Hydra) frente a Fail2ban y Hardening SSH

## Parte 1: Despliegue de Fail2ban y endurecimiento en SSH-SRV

```bash
sudo apt-get update && sudo apt-get install -y fail2ban
sudo tee /etc/fail2ban/jail.local << 'EOF'
[sshd]
enabled = true
port = ssh
maxretry = 3
findtime = 300
bantime = 600
EOF

sudo sed -i 's/^#*PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config
sudo sed -i 's/^#*MaxAuthTries.*/MaxAuthTries 3/' /etc/ssh/sshd_config
sudo sshd -t
sudo systemctl enable --now fail2ban
sudo systemctl restart fail2ban ssh
```

## Parte 2: Prueba controlada con Hydra desde KALI-AUD

```bash
printf "123456\npassword\nadmin123\ntoor\n" > /tmp/pass.txt
hydra -l ubuntu -P /tmp/pass.txt -t 4 ssh://10.88.2.20
```

## Explicación técnica y verificación

Al configurar la cárcel `[sshd]` en `/etc/fail2ban/jail.local` con `maxretry = 3` y `findtime = 300`, Fail2ban supervisa continuamente los eventos de autenticación fallida del demonio `sshd`. Cuando `KALI-AUD` ejecuta Hydra y supera los 3 intentos erróneos en menos de 5 minutos, Fail2ban inserta automáticamente una regla en el firewall local bloqueando la IP origen `10.88.2.50` durante 600 segundos (`bantime = 600`). De forma complementaria, `PermitRootLogin no` impide ataques directos sobre el usuario `root` y `MaxAuthTries 3` limita los intentos por conexión TCP. Verifica en `SSH-SRV` con `sudo fail2ban-client status sshd` (confirmando `Currently banned: 1` con la IP de `KALI-AUD`) y `sudo sshd -T | grep -E 'permitrootlogin|maxauthtries'`.
