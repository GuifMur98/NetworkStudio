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
## Para qué sirve este tema

Un servicio **OpenSSH** accesible con autenticación por contraseña habilitada es uno de los objetivos más atacados en cualquier red expuesta. Al mismo tiempo, durante una prueba de penetración interna autorizada, comprometer un servidor bastión o una máquina de salto (*jump host*) suele abrir el paso hacia segmentos internos aislados mediante técnicas de **pivoting y tunneling** como **SSH Dynamic SOCKS5** y **retransmisión de puertos con `socat`**. Dominar tanto la ofensiva controlada (**Hydra** + túneles) como la defensa en capas (**Fail2ban**, llaves **Ed25519** y filtrado egress/bastionado) es esencial para equipos Red y Blue.

## Fuerza bruta SSH controlada con Hydra frente a defensa con Fail2ban

En pruebas autorizadas de laboratorio se mide la resistencia de las políticas de bloqueo antes de desplegar un servicio en producción:

| Escenario de defensa SSH | Resultado frente a `hydra` | Tiempo hasta bloqueo / impacto | Recomendación operativa |
| :--- | :--- | :--- | :--- |
| **Sin controles (`PasswordAuthentication yes`)** | Hydra prueba cientos de combinaciones por minuto | Nunca bloquea; éxito probable ante contraseñas débiles | Inaceptable en producción |
| **Fail2ban sobre `/var/log/auth.log`** | Tras `maxretry = 3` fallos en `findtime`, banea la IP atacante en `nftables`/`iptables` | Bloqueo automático en < 5 segundos durante `bantime` | Excelente control reactivo y alerta temprana |
| **Hardening OpenSSH (`PasswordAuthentication no`)** | Hydra ni siquiera intenta contraseñas; el servidor solo acepta `publickey` | Inmunidad total frente a diccionarios | **Defensa definitiva obligatoria** |

```bash
# Prueba controlada en laboratorio con diccionario acotado y 4 hilos (-t 4)
hydra -l testuser -P /usr/share/wordlists/small_passwords.txt ssh://10.88.2.20 -t 4 -V
```

En el servidor Linux objetivo, desplegar **Fail2ban** detiene ataques automatizados de forma inmediata incluso mientras se completa la migración a llaves asimétricas:

```text
# /etc/fail2ban/jail.local
[DEFAULT]
ignoreip = 127.0.0.1/8 10.10.99.0/24
bantime  = 3600
findtime = 600
maxretry = 3
banaction = nftables-multiport

[sshd]
enabled  = true
port     = ssh
backend  = systemd
```

Tras reiniciar el servicio (`sudo systemctl restart fail2ban`), `sudo fail2ban-client status sshd` muestra en tiempo real el contador de intentos fallidos y las IPs bloqueadas activamente en la jaula `sshd`. A continuación, endurecer `/etc/ssh/sshd_config` con `PasswordAuthentication no`, `PermitRootLogin no` y `PubkeyAuthentication yes` (claves Ed25519) elimina por completo la superficie de fuerza bruta.

## Pivoting en redes segmentadas: SSH Dynamic SOCKS5 y `socat`

En arquitecturas empresariales segmentadas, la subred de bases de datos o gestión (`172.16.50.0/24`) no es enrutable desde el exterior ni desde la VLAN de usuarios; únicamente un servidor intermedio o bastión (`10.88.2.20`) dispone de doble interfaz o ruta autorizada hacia ese segmento.

1. **Túnel dinámico SOCKS5 con SSH (`-D`):** crea un proxy SOCKS5 en `127.0.0.1:1080` de la estación Kali. Todo el tráfico enviado a ese puerto local viaja cifrado por SSH hasta el nodo pivote y sale desde allí hacia la red interna:

```bash
# 1. Levantar proxy SOCKS5 local en background sin ejecutar shell remota (-N)
ssh -N -D 1080 ops@10.88.2.20

# 2. Verificar /etc/proxychains4.conf (última línea: socks5 127.0.0.1 1080)
# 3. Escanear la subred interna segmentada usando TCP Connect (-sT) y sin ping (-Pn)
proxychains4 -q nmap -sT -Pn -p 22,80,3306,5432 172.16.50.10
```

Observa por qué son obligatorios `-sT` y `-Pn` con `proxychains4`: el protocolo SOCKS5 únicamente encapsula flujos TCP completos (`connect()`) y **no transporta paquetes raw SYN ni ICMP Echo**; si ejecutas `-sS`, Nmap intentará enviar paquetes raw fuera del proxy y fallará.

2. **Reenvío de puertos punto a punto con `socat`:** cuando un equipo intermedio comprometido no dispone de cliente SSH con forwarding habilitado o necesitas exponer un servicio interno específico hacia una herramienta que no soporta SOCKS5:

```bash
# En el nodo pivote (10.88.2.20): reenviar TCP 9090 entrante hacia el servidor interno 172.16.50.10:80
socat TCP-LISTEN:9090,fork,reuseaddr TCP:172.16.50.10:80
```

## Contramedidas Blue Team frente a pivoting lateral

Entender cómo opera un túnel SSH o `socat` permite al Blue Team detectarlo y bloquearlo eficazmente:
- En `/etc/ssh/sshd_config` de servidores no destinados a salto, deshabilita explícitamente el reenvío de puertos con `AllowTcpForwarding no` y `PermitTunnel no`.
- Aplica políticas estrictas de **egress filtering** en el firewall entre la DMZ y la red interna de bases de datos (un servidor web solo debe alcanzar el puerto `5432/3306` de su DB concreta, nunca toda la subred `/24` ni puertos administrativos `22/3389`).
- Monitoriza procesos anómalos a la escucha en hosts intermedios mediante `ss -tulnp` o reglas EDR/auditd que alerten sobre ejecuciones de `socat` o túneles SSH persistentes.

## Errores comunes

- **Lanzar `proxychains4 nmap -sS` esperando escaneo rápido:** `-sS` utiliza raw sockets ICMP/SYN que el proxy SOCKS5 ignora; usa siempre `-sT -Pn` a través de `proxychains`.
- **Olvidar incluir la subred de administración (`ignoreip`) en `/etc/fail2ban/jail.local`:** si un script o administrador equivoca la clave SSH tres veces desde el bastión corporativo, Fail2ban bloqueará la propia red de operaciones.
- **Usar `iptables` en `banaction` sobre distribuciones modernas (Debian 12 / Ubuntu 24 / RHEL 9) que operan con `nftables`:** revisa siempre `fail2ban-client status sshd` y los logs `/var/log/fail2ban.log` para confirmar que la regla de baneo realmente se inserta en el firewall activo.
- **Dejar un proceso `socat` escuchando en `0.0.0.0:9090` tras finalizar una prueba o diagnóstico:** abre una pasarela permanente hacia una subred protegida si no se cierra ni se limita por IP origen.

## Checklist antes de avanzar

- [ ] Ejecutar una auditoría controlada con `hydra` y verificar el bloqueo en tiempo real con `fail2ban-client status sshd`.
- [ ] Eliminar la superficie de fuerza bruta deshabilitando `PasswordAuthentication` en `sshd_config`.
- [ ] Construir un túnel dinámico `ssh -N -D 1080` y enumerar una red segmentada usando `proxychains4 nmap -sT -Pn`.
- [ ] Configurar reenvíos puntuales con `socat` y aplicar controles Blue Team (`AllowTcpForwarding no`, egress firewall).
