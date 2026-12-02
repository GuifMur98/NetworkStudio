---
title: "Blue Team Defense: Correlación de Tráfico Malicioso, ACLs y Hardening Activo"
order: 2
duration: 45
objectives:
  - "Detectar huellas de escaneos Nmap, fuerza bruta SSH y enumeración HTTP mediante logs Syslog/FortiGate/ss/PCAP."
  - "Implementar mitigaciones inmediatas en router Cisco IOS (ACLs, VTY access-class, SSHv2) y FortiGate (IPS/Local-In Policy)."
  - "Validar mediante re-test tras aplicar mitigación que la superficie de ataque quedó cerrada."
examTopics: ["KALI-2.1", "KALI-2.2"]
lab: "kali-02-blue-team-hardening-defensa"
quiz:
  - q: "Al inspeccionar un PCAP en Wireshark, observas cientos de paquetes TCP SYN desde una sola IP origen hacia decenas de puertos secuenciales seguidos de RST. ¿Qué patrón indica?"
    options:
      - "Un escaneo de puertos TCP (SYN Scan tipo Nmap)"
      - "Una sesión normal DHCPv4 DORA"
      - "Actualización normal de vecinos OSPF"
      - "Sincronización NTP"
    answer: 0
    explain: "Múltiples SYN hacia distintos puertos en milisegundos con RST o ICMP unreachable es la firma clásica de un port scan."
  - q: "En FortiGate, ¿qué sección permite restringir qué IPs de origen pueden conectarse a la GUI HTTPS o SSH del propio firewall?"
    options:
      - "Local-In Policy o 'trustedhost' en el administrador (junto a allowaccess en interfaz)"
      - "Virtual IP DMZ"
      - "Central SNAT"
      - "DHCP Option 150"
    answer: 0
    explain: "trustedhost en 'config system admin' y 'config firewall local-in-policy' protegen directamente los servicios de plano de control del FortiGate."
  - q: "¿Cuál es la última fase obligatoria tras aplicar reglas de hardening o ACLs en defensa Blue Team?"
    options:
      - "Re-escanear / re-probar el vector mitigado (Verification) verificando que las funciones legítimas no se rompieron"
      - "Borrar todos los registros Syslog"
      - "Reiniciar todas las switches en producción sin ventana"
      - "Desactivar SSH"
    answer: 0
    explain: "Toda corrección de seguridad requiere validación dual: comprobar que el fallo quedó cerrado y que ningún servicio de negocio resultó bloqueado."
  - q: "¿Qué comando Linux permite detectar qué procesos están recibiendo conexiones activas o intentos repetidos en puertos locales?"
    options:
      - "ss -tunap y journalctl -u sshd -n 50"
      - "uname -a"
      - "lsmod"
      - "pwd"
    answer: 0
    explain: "ss -tunap muestra sockets activos/establecidos con IP remota y proceso local; journalctl revela fallos repetidos de autenticación SSH."
---
## Para qué sirve este tema

Encontrar vulnerabilidades es solo la mitad del trabajo; la función crítica del **Blue Team** consiste en **detectar el ataque en logs/capturas, cerrar la brecha en caliente sin tirar el negocio y demostrar mediante re-test que el exploit/escaneo ya no funciona**.

## 1. Indicadores de Compromiso / Reconocimiento en Red

| Evidencia | Dónde Se Observa | Contramedida Inmediata |
| :--- | :--- | :--- |
| Ráfaga de `TCP SYN` a puertos varios | Wireshark / `diagnose sniffer` | Política IPS / ACL de borde + segmentación VLAN |
| Múltiples fallos `Failed password` SSH | `journalctl -u sshd` / IOS Syslog | `login block-for` + `PubkeyAuthentication` + `access-class` |
| Respuestas 404 masivas en rutas `/admin` | Nginx `/var/log/nginx/access.log` | WAF/Rate-limit + eliminar directorios de respaldo expuestos |

## 2. Cierre Coordinado Cisco IOS + FortiGate + Linux

1. **Cisco IOS:** pasar VTY exclusivamente a SSHv2 con `access-class` desde subred de administración y eliminar Telnet.
2. **FortiGate:** restringir administradores con `set trusthost1 <RED_ADMIN>` y aplicar `local-in-policy` / sensor **IPS**.
3. **Linux:** `firewall-cmd` restringido por IP origen + deshabilitar contraseñas SSH.
4. **Re-test:** lanzar nuevamente `nmap` desde el host auditor y confirmar puertos cerrados (`filtered`) sin pérdida de acceso para la red de administración.

## Errores comunes

- Bloquear tu propia IP administrativa en una `access-class` o `local-in-policy` al aplicarla en vivo.
- Cerrar un ticket de remediación sin ejecutar un segundo escaneo de validación post-cambio.

## Checklist antes de avanzar

- [ ] Identificar port-scans y brute-force en PCAP y `journalctl`.
- [ ] Aplicar defensa en tres capas (Cisco ACL + FortiGate trustedhost + Linux firewalld).
- [ ] Ejecutar el **re-test de verificación** tras cerrar puertos.
