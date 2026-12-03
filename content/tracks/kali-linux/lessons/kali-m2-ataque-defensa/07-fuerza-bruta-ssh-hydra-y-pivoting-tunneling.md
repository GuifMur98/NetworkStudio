---
title: "Fuerza Bruta SSH (Hydra vs Fail2ban) y Pivoting (SSH SOCKS / Socat)"
order: 7
duration: 50
objectives:
  - "Medir la resistencia de servicios SSH expuestos usando ataques de diccionario controlados con **Hydra**."
  - "Implementar mitigación en vivo con **Fail2ban**, bloqueo de `PasswordAuthentication` y llaves Ed25519."
  - "Comprender el movimiento lateral (**Pivoting**) en redes segmentadas creando túneles `ssh -D` (SOCKS5) y reenvíos `socat`."
examTopics: ["KALI-3.2", "Hydra-Fail2ban", "Pivoting-SOCKS"]
lab: "kali-07-hydra-ssh-vs-fail2ban"
quiz:
  - q: "¿Cómo bloquea automáticamente **Fail2ban** un ataque de fuerza bruta SSH lanzado con Hydra?"
    options:
      - "Monitoriza `/var/log/auth.log` / `journald` y, tras superar `maxretry` fallos en `findtime`, inserta una regla dinámica de rechazo en `nftables`/`iptables`/`ufw` durante `bantime`"
      - "Apaga la tarjeta de red del servidor"
      - "Cambia todas las contraseñas de usuario"
      - "Reinicia el kernel Linux"
    answer: 0
    explain: "Fail2ban detiene diccionarios automatizados en segundos baneando la IP origen en el firewall local."
  - q: "¿Qué hace el parámetro `ssh -D 1080 usuario@pivote` durante una prueba de segmentación?"
    options:
      - "Abre un proxy **SOCKS5** dinámico local en `127.0.0.1:1080` para tunelizar herramientas como Nmap/proxychains a través del nodo pivote hacia una subred interna"
      - "Descarga el archivo `/etc/passwd`"
      - "Borra el historial bash"
      - "Cambia la contraseña del usuario"
    answer: 0
    explain: "Dynamic Port Forwarding (`-D`) junto con `/etc/proxychains4.conf` permite alcanzar segmentos internos que no tienen ruta directa desde el exterior."
  - q: "¿Cuál es la defensa definitiva en SSH que elimina el éxito de ataques de diccionario por contraseña?"
    options:
      - "Deshabilitar `PasswordAuthentication no` en `/etc/ssh/sshd_config` exigiendo exclusivamente llaves asimétricas Ed25519/RSA"
      - "Cambiar el puerto 22 al 23 (Telnet)"
      - "Permitir `PermitRootLogin yes` sin clave"
      - "Usar contraseñas de 4 dígitos"
    answer: 0
    explain: "Sin autenticación por contraseña habilitada, Hydra no puede probar ningún diccionario contra el servicio."
  - q: "¿Para qué utiliza un auditor la herramienta `socat` cuando necesita reenviar tráfico TCP en un salto intermedio sin cliente SSH completo?"
    options:
      - "Actúa como relay bidireccional TCP/UDP (`socat TCP-LISTEN:8080,fork TCP:172.16.50.10:80`)"
      - "Para compilar módulos del kernel"
      - "Para crear particiones GPT"
      - "Para formatear discos en XFS"
    answer: 0
    explain: "Socat establece túneles de puerto ligeros punto-a-punto en casi cualquier servidor Linux."
---
## Auditoría de Autenticación SSH: Ataque y Defensa Real
Un servicio SSH con acceso por contraseña es uno de los blancos más golpeados de Internet:
```bash
# Prueba controlada en laboratorio con diccionario acotado
hydra -l testuser -P /tmp/small_wordlist.txt ssh://10.88.2.20 -t 4
```
**Defensa en capas en el servidor objetivo:**
1. `/etc/fail2ban/jail.local`: `[sshd] enabled = true, maxretry = 3, findtime = 600, bantime = 3600`.
2. `/etc/ssh/sshd_config`: `PasswordAuthentication no`, `PermitRootLogin no`, `PubkeyAuthentication yes`.

## Pivoting en Redes Segmentadas
En una prueba de intrusión interna real, el auditor rara vez alcanza directamente la VLAN de Base de Datos:
- **Dynamic SOCKS5 via SSH:** `ssh -N -D 1080 ops@10.88.2.20` -> Luego ejecuta `proxychains4 nmap -sT -Pn 172.16.50.0/24`.
- **Port Forward directo con Socat:** `socat TCP-LISTEN:9090,fork TCP:172.16.50.10:80` (expone temporalmente un servicio interno a través del bastión).
Comprender estos túneles enseña al arquitecto Blue Team por qué el firewall de egress y el control de sesiones bastión son vitales.
