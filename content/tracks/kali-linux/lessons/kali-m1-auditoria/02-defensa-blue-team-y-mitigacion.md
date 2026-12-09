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

Encontrar vulnerabilidades con Nmap o Nikto es solo la primera mitad del ciclo de seguridad. La responsabilidad crítica del **Blue Team** consiste en **detectar la huella exacta del reconocimiento o ataque en registros y capturas**, aplicar **remediación coordinada sin interrumpir los servicios del negocio** en routers Cisco IOS, firewalls FortiGate y servidores Linux, y ejecutar un **re-test de verificación** que demuestre objetivamente que la brecha quedó cerrada.

## Indicadores de reconocimiento y compromiso en infraestructura

Cada técnica ofensiva deja rastros característicos en el plano de red y en los logs del sistema. Correlacionar al menos dos fuentes (por ejemplo, PCAP/sniffer del firewall junto con Syslog o `journald`) evita perseguir falsos positivos:

| Vector ofensivo | Huella técnica en red / logs | Dónde observarlo | Contramedida Blue Team inmediata |
| :--- | :--- | :--- | :--- |
| **Escaneo TCP SYN (Nmap)** | Ráfaga de paquetes `SYN` hacia múltiples puertos seguidos de `RST` desde una IP única | Wireshark / `tshark`, `diagnose sniffer` en FortiGate | Sensor IPS con firma de Port Scan + ACL/política de borde + segmentación |
| **Fuerza bruta SSH (Hydra)** | Decenas de líneas `Failed password for invalid user` o `Connection closed by authenticating user` | Linux `journalctl -u sshd`, IOS `show logging` | `PasswordAuthentication no`, `Fail2ban` o IOS `login block-for` + `access-class` |
| **Enumeración web (`gobuster`/`nikto`)** | Picos de códigos HTTP `404`/`403` hacia rutas `/admin`, `.env`, `.bak` y User-Agent de escáner | `/var/log/nginx/access.log` o log WAF/IPS | Rate-limiting (`limit_req`), WAF/IPS y eliminación de respaldos expuestos |
| **SNMP / Telnet en claro** | Tráfico UDP 161 con community `public` o sesiones TCP 23 legibles en plano | `tshark -Y "snmp or telnet"` | Migrar a SNMPv3 `authPriv` + ACL y deshabilitar Telnet (`transport input ssh`) |

## Triaje en caliente sobre Linux, Cisco IOS y FortiGate

Cuando salta una alerta de comportamiento anómalo, el analista Blue Team inspecciona conexiones vivas y eventos de autenticación antes de aplicar bloqueos:

```bash
# 1. En servidor Linux: sockets activos, procesos a la escucha y fallos SSH recientes
ss -tunap
sudo journalctl -u sshd -n 40 --no-pager

# 2. Buscar las IPs que generan más errores 404 en Nginx (fuerza bruta de rutas)
awk '$9 == 404 {print $1}' /var/log/nginx/access.log | sort | uniq -c | sort -nr | head -n 10
```

En **FortiGate**, el equivalente de inspección inmediata en consola permite observar tráfico en vivo y validar qué política lo está procesando:

```text
# Sniffer nativo de FortiGate para ver escaneos hacia la DMZ (verbose 4 muestra interfaz)
diagnose sniffer packet any "host 10.88.1.20 and tcp[tcpflags] & tcp-syn != 0" 4 20
```

## Cierre coordinado en tres capas y verificación post-cambio

La remediación eficaz actúa de forma conjunta sobre el router/switch de red, el firewall perimetral y el servidor final:

```text
! === 1. Cisco IOS: endurecimiento de plano de gestión VTY ===
ip access-list standard ACL_ADMIN_ONLY
 permit 10.10.99.0 0.0.0.255
 deny   any log
!
ip ssh version 2
login block-for 180 attempts 4 within 60
login quiet-mode access-class ACL_ADMIN_ONLY
!
line vty 0 4
 access-class ACL_ADMIN_ONLY in
 transport input ssh
```

```text
# === 2. FortiGate: restringir acceso de gestión al firewall (trustedhost + local-in-policy) ===
config system admin
    edit "admin"
        set trusthost1 10.10.99.0 255.255.255.0
    next
end

config firewall local-in-policy
    edit 1
        set intf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set action deny
        set service "SSH" "HTTPS"
        set schedule "always"
    next
end
```

```bash
# === 3. Servidor Linux: cerrar superficie en firewalld y validar estado ===
sudo firewall-cmd --permanent --remove-service=http
sudo firewall-cmd --permanent --add-rich-rule='rule family="ipv4" source address="10.10.99.0/24" service name="ssh" accept'
sudo firewall-cmd --reload
```

Tras aplicar los controles, es obligatorio ejecutar la **fase de Verification (Re-test)**: vuelve a lanzar exactamente el mismo comando `nmap -sS -sV -p 22,23,80,443 10.88.1.20` desde el host auditor en la subred no autorizada y verifica que los puertos administrativos cambiaron de `open` a `filtered` o `closed`, mientras que desde la subred de administración `10.10.99.0/24` el acceso SSH y el servicio de negocio operan con normalidad.

## Errores comunes

- **Aplicar `access-class` o `local-in-policy` sin incluir tu propia IP o subred de gestión:** perderás inmediatamente tu sesión SSH/HTTPS hacia el equipo remoto antes de guardar los cambios.
- **Definir `trusthost` solo en un administrador dejando otro usuario admin sin restricción:** en FortiGate, mientras exista un único administrador sin `trusthost` configurado, el servicio sigue aceptando intentos de login desde cualquier origen (aunque fallen por usuario).
- **Cerrar un ticket de mitigación sin ejecutar un re-test posterior:** reglas mal ordenadas en firewalld o listas aplicadas en dirección incorrecta (`out` en vez de `in`) dejan el puerto igual de expuesto que antes.
- **Bloquear IPs temporalmente sin corregir la causa raíz:** expulsar una IP atacante en el firewall mientras Telnet o SNMPv2c `public` siguen habilitados solo pospone el siguiente incidente desde otra IP.

## Checklist antes de avanzar

- [ ] Correlacionar un escaneo Nmap, un ataque de fuerza bruta SSH y una enumeración web en logs y PCAP.
- [ ] Inspeccionar conexiones y eventos en caliente mediante `ss -tunap`, `journalctl` y `diagnose sniffer`.
- [ ] Aplicar hardening coordinado en Cisco IOS (`access-class`, `login block-for`), FortiGate (`trusthost`, `local-in-policy`) y Linux (`firewalld`).
- [ ] Ejecutar el **re-test de verificación** desde Kali confirmando cierre de vectores sin afectar servicios legítimos.
