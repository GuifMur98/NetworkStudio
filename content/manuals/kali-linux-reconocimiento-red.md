---
title: "Kali Linux · Guía Integrada: Reconocimiento y Auditoría de Red Cisco (9 Ejercicios)"
order: 26
category: "Ciberseguridad"
description: "Guía práctica de 9 ejercicios reales de auditoría sobre topologías Cisco IOS: descubrimiento Nmap, traceroute, fingerprinting HTTP, Nikto, Gobuster, Wireshark y mitigación con ACLs."
readTimeMinutes: 50
---

# Guía Integrada: Kali Linux — Reconocimiento y Auditoría de una Red Cisco

En operaciones profesionales de seguridad ofensiva (**Red Team** / *Pentesting*) y defensa activa (**Blue Team**), el reconocimiento riguroso de la superficie de exposición determina la diferencia entre una auditoría precisa con evidencias reproducibles y un escaneo ruidoso que colapsa equipos críticos o genera falsos positivos. Toda prueba debe ejecutarse exclusivamente bajo alcance autorizado (*Rules of Engagement*), documentando cada artefacto de red y su correspondiente remediación arquitectónica.

Esta guía desarrolla de principio a fin **9 ejercicios integrados de laboratorio** ejecutados desde una estación **Kali Linux** frente a una infraestructura corporativa basada en routers y switches **Cisco IOS** con servicios web en DMZ y acceso administrativo heredado.

---

## 1. Ciclo Metodológico de Auditoría y Matriz de Contramedidas

![Ciclo metodológico de reconocimiento autorizado y análisis forense de tráfico en Kali Linux](/illustrations/manuals/kali-linux-reconocimiento-red.svg)

El ciclo de auditoría sigue una progresión estricta de menor a mayor intrusividad: primero se valida el contexto propio de capa 2/3 del auditor; luego se descubren hosts activos evitando tormentas innecesarias de tráfico; posteriormente se mapea la topología de enrutamiento L3; se enumeran puertos, banners y servicios; se evalúa la capa de aplicación HTTP/HTTPS; se demuestra el impacto real de protocolos en texto claro mediante captura forense; y finalmente se implementa y verifica el endurecimiento (*hardening*) directamente en Cisco IOS.

| Fase Metodológica | Herramientas Kali | Objetivo Técnico Interno | Contramedida Defensiva (Cisco / Blue Team) |
| :--- | :--- | :--- | :--- |
| **1. Contexto local** | `ip`, `ss`, `/etc/resolv.conf` | Validar subred autorizada, gateway y DNS activos | Segmentación por VLAN de gestión y menor privilegio |
| **2. Descubrimiento L2/L3** | `nmap -sn`, `arp-scan` | Enumerar dispositivos vivos sin tocar puertos de aplicación | **Dynamic ARP Inspection (DAI)** y **Port Security** |
| **3. Trazado de ruta L3** | `traceroute`, `mtr` | Identificar saltos, rutas asimétricas y filtros intermedios | Control de respuestas ICMP/UDP en borde y CoPP |
| **4. Enumeración TCP/UDP** | `nmap -sS -sV -O -sU` | Detectar estados de puertos, versiones y huella del SO | Cerrar Telnet/HTTP, ACLs por rol, *Control Plane Policing* |
| **5. Auditoría Web** | `curl`, `whatweb`, `nikto`, `gobuster` | Hallar cabeceras inseguras, rutas ocultas y métodos peligrosos | WAF, cabeceras TLS/CSP, deshabilitar listados de directorio |
| **6. Análisis forense** | `tshark`, Wireshark | Demostrar captura pasiva de credenciales en texto plano | Migrar obligatoriamente a **SSHv2**, **HTTPS** y **SFTP** |

---

## 2. Fase de Contexto y Descubrimiento (Ejercicios 1, 2 y 3)

### Ejercicio 1 — Validar tu Propia Red y Punto de Pivote
Antes de emitir cualquier sonda, el auditor verifica sus interfaces, tabla de rutas y resolvedores DNS. Escanear desde una interfaz incorrecta o fuera del prefijo autorizado puede impactar redes de terceros o atravesar enlaces VPN no contemplados en el alcance.

```bash
ip -br addr show
ip route show
cat /etc/resolv.conf
ss -tulnp
```

**Qué observar:** Confirma qué interfaz (`eth0` o `ens3`) posee la ruta por defecto (`default via 192.168.10.1`) y verifica el prefijo exacto (`/24`, `/26`) que delimita la subred local del laboratorio.

### Ejercicio 2 — Descubrimiento de Equipos Activos en LAN (`nmap -sn` vs `arp-scan`)
Cuando ejecutas `nmap -sn` dentro de una subred local conectado directamente por Ethernet, Nmap no envía paquetes ICMP Echo sino **solicitudes ARP (`ARP Who-has`)**, ya que ningún host puede ocultar su MAC si participa en comunicación IPv4 local (eludiendo así firewalls locales de Windows/Linux que bloquean `ping`). Contra subredes remotas detrás de un router Cisco, `nmap -sn` alterna automáticamente a sondas L3 (`ICMP Echo Request`, `TCP SYN 443`, `TCP ACK 80` y `ICMP Timestamp`).

```bash
# Descubrimiento híbrido sin escaneo de puertos (-sn) exportando en los 3 formatos (-oA)
nmap -sn 192.168.10.0/24 -oA 01_host_discovery

# Descubrimiento explícito por tramas ARP en capa 2 (solo segmento local)
sudo arp-scan --interface=eth0 --localnet
```

**Salida típica de `arp-scan`:**
```text
Interface: eth0, type: EN10MB, MAC: 08:00:27:4a:19:c2, IPv4: 192.168.10.50
192.168.10.1    ca:01:1a:bc:00:00       Cisco Systems, Inc
192.168.10.20   08:00:27:81:de:04       PCS Systemtechnik GmbH (VirtualBox)
2 packets received by filter, 0 packets dropped by kernel
```

### Ejercicio 3 — Trazado de Ruta hasta la DMZ (`traceroute`)
Cada salto incrementa el campo **TTL** (*Time To Live*) de la cabecera IP empezando en `TTL=1`. Cuando un router decrementa el TTL a `0`, descarta el paquete y devuelve `ICMP Type 11 (Time Exceeded)` revelando su interfaz de ingreso. En redes donde un firewall perimetral bloquea sondas UDP o ICMP, el modo TCP SYN (`-T -p 80`) imita un inicio legítimo de conexión web para revelar el camino completo.

```bash
# Traceroute clásico UDP/ICMP sin resolución DNS (-n)
traceroute -n 172.16.50.10

# Traceroute TCP SYN hacia puerto 80 para atravesar ACLs que filtran ICMP/UDP
sudo traceroute -T -p 80 -n 172.16.50.10
```

Si aparecen asteriscos (`* * *`) en un salto intermedio pero el destino final responde, significa que ese router o firewall intermedio suprime respuestas `ICMP Time Exceeded` o aplica limitación de tasa (*ICMP rate limiting*), no que exista pérdida de paquetes hacia el servidor.

---

## 3. Enumeración de Puertos, Servicios y Huella de Sistema Operativo (Ejercicio 4)

El escaneo **TCP SYN (`-sS`)**, conocido como *half-open scan*, envía únicamente el primer paquete `SYN`. Si el puerto escucha, el destino responde `SYN/ACK` y el kernel de Kali responde inmediatamente con `RST` sin completar el *three-way handshake* (aunque hoy la mayoría de firewalls stateful e IDS registran igualmente el intento). Cuando se añade detección de versiones (`-sV`) y scripts NSE seguros (`-sC`), Nmap sí completa la conexión TCP para leer banners e intercambiar sondas específicas de aplicación.

```bash
# Escaneo TCP de precisión con razón de estado (--reason) y detección de SO (-O)
sudo nmap -sS -sV -O -sC -p 21,22,23,80,443,161,8080 --reason 172.16.50.10 -oA 02_service_scan

# Escaneo UDP selectivo sobre servicios de infraestructura (DNS, DHCP, NTP, SNMP)
sudo nmap -sU -p 53,67,123,161 --reason 192.168.10.1
```

| Estado Reportado por Nmap | Evidencia en Red (`--reason`) | Interpretación Técnica de Auditoría |
| :--- | :--- | :--- |
| **`open`** | Recibe `TCP SYN/ACK` o respuesta de aplicación UDP | Servicio activo aceptando conexiones; superficie evaluable |
| **`closed`** | Recibe `TCP RST/ACK` o `ICMP Port Unreachable` | Host alcanzable L3 sin demonio escuchando en ese puerto |
| **`filtered`** | Sin respuesta tras reintentos o `ICMP Admin Prohibited` | ACL de router Cisco o firewall descartando activamente paquetes |
| **`open\|filtered`** | Sin respuesta en escaneo UDP (`-sU`) | Común en UDP: el paquete fue descartado o el servicio no responde a sondas vacías |

---

## 4. Auditoría de Servicios Web en DMZ (Ejercicios 5, 6 y 7)

### Ejercicio 5 — Fingerprinting HTTP y Cabeceras Defensivas (`curl`, `whatweb`)
Antes de lanzar escáneres ruidosos, inspecciona manualmente las cabeceras HTTP con `curl` y `whatweb`. Revelan el servidor (`Apache/2.4.x`, `nginx`, `Cisco-IOS`), lenguajes backend (`X-Powered-By`), cookies de sesión carentes de atributos `HttpOnly`/`Secure`/`SameSite` y ausencia de cabeceras de mitigación en navegador (`Strict-Transport-Security`, `X-Frame-Options`, `Content-Security-Policy`).

```bash
curl -i -s -L http://172.16.50.10 | head -n 30
whatweb -v -a 3 http://172.16.50.10
```

### Ejercicio 6 — Escáner Automatizado de Configuraciones Inseguras (`nikto`)
`nikto` evalúa miles de firmas buscando archivos residuales (`/phpinfo.php`, `/server-status`, copias `.bak`), métodos HTTP riesgosos (`PUT`, `DELETE`, `TRACE` que facilita *Cross-Site Tracing*) y versiones de servidor con vulnerabilidades conocidas.

```bash
nikto -h http://172.16.50.10 -o 03_nikto_report.txt
```

### Ejercicio 7 — Enumeración de Directorios y Recursos Ocultos (`gobuster`)
Mediante fuerza bruta controlada contra diccionarios curados, `gobuster` identifica paneles administrativos (`/admin`, `/manager`), respaldos de configuración o repositorios expuestos (`/.git/HEAD`). Ajustar la concurrencia (`-t 20`) y filtrar códigos de estado evita saturar servidores embebidos o disparar bloqueos automáticos por umbral de peticiones.

```bash
gobuster dir -u http://172.16.50.10 \
  -w /usr/share/wordlists/dirb/common.txt \
  -x php,txt,bak,conf \
  -t 20 -o 04_gobuster_dirs.txt
```

---

## 5. Demostración Forense de Texto Plano y Endurecimiento Cisco IOS (Ejercicios 8 y 9)

### Ejercicio 8 — Por Qué Telnet y HTTP Comprometen la Red (`tshark` / Wireshark)
Telnet (`TCP/23`) transmite cada carácter pulsado sin cifrado ni integridad. Durante una captura en el enlace de acceso o mediante port mirroring (SPAN) en el switch Cisco, cualquier observador pasivo reconstruye la sesión completa con `tshark`:

```bash
# Capturar tráfico hacia TCP/23 mientras el operador inicia sesión por Telnet
sudo tshark -i eth0 -f "tcp port 23" -w telnet_capture.pcap

# Reconstruir el flujo TCP completo en consola (equivale a Follow TCP Stream en Wireshark)
tshark -r telnet_capture.pcap -q -z follow,tcp,ascii,0
```

**Salida forense típica reconstruida (`Follow TCP Stream`):**
```text
===================================================================
Follow: tcp,ascii
Node 0: 192.168.10.50:49812
Node 1: 192.168.10.1:23
User Access Verification
Username: aaddmmiinn
Password: Cciissccoo##22002266
R1>enable
Password: EEnnaabblleeSSeeccrreett
R1#
===================================================================
```

La duplicación visible (`aaddmmiinn`) refleja el modo estándar de eco remoto en Telnet: el cliente envía cada carácter y el router Cisco devuelve el mismo carácter para dibujarlo en pantalla, exponiendo credenciales privilegiadas al primer sniffer en el segmento.

### Ejercicio 9 — Defensa Activa y Remediación en Cisco IOS (Blue Team)
Una vez documentados los hallazgos (Telnet abierto, HTTP sin cifrar en DMZ, acceso administrativo sin restricción de origen), el ingeniero aplica endurecimiento integral sobre el router Cisco:
1. Genera llaves criptográficas RSA de 2048 bits y fuerza estrictamente **SSHv2**.
2. Crea una **ACL extendida** que permite gestión SSH exclusivamente desde la subred dedicada de administración (`10.10.99.0/24`), deniega y registra (`log`) todo intento de Telnet (`TCP/23`) y restringe el acceso público hacia la DMZ únicamente al puerto HTTPS (`TCP/443`).
3. Aplica `transport input ssh` en todas las líneas VTY y vincula la ACL en la interfaz perimetral de entrada.

```cisco
configure terminal
ip domain-name empresa.local
crypto key generate rsa modulus 2048
ip ssh version 2
ip ssh time-out 60
ip ssh authentication-retries 3
!
ip access-list extended DEFENSA-PERIMETRAL
 remark Permitir administracion SSHv2 solo desde VLAN de gestion
 permit tcp 10.10.99.0 0.0.0.255 any eq 22
 remark Bloquear y auditar intentos de Telnet heredado
 deny tcp any any eq 23 log
 remark Permitir unicamente HTTPS publico hacia servidor en DMZ
 permit tcp any host 172.16.50.10 eq 443
 remark Bloqueo explicito con registro para SIEM/Syslog
 deny ip any any log
!
interface GigabitEthernet0/0
 ip access-group DEFENSA-PERIMETRAL in
!
line vty 0 4
 login local
 transport input ssh
 exec-timeout 5 0
end
write memory
```

### Re-verificación Post-Mitigación desde Kali Linux
```bash
sudo nmap -sS -p 22,23,80,443 --reason 172.16.50.10
```

**Salida verificada tras aplicar la ACL:**
```text
PORT    STATE    SERVICE REASON
22/tcp  filtered ssh     no-response
23/tcp  filtered telnet  no-response
80/tcp  filtered http    no-response
443/tcp open     https   syn-ack
```

---

## Errores Comunes y Troubleshooting en Auditorías

1. **Lanzar escaneos agresivos (`-T5` o `gobuster -t 100`) sobre equipos de red o servidores embebidos:** Provoca saturación de CPU en el plano de control de routers Cisco antiguos o pérdida de paquetes que falsea puertos abiertos como `filtered`. **Solución:** Usar temporización equilibrada (`-T3` o `-T4`) y limitar la tasa de paquetes en redes sensibles.
2. **Olvidar `-nn` o `-n` al capturar o trazar rutas:** La resolución DNS inversa masiva genera tráfico UDP/53 adicional hacia servidores corporativos y ralentiza drásticamente las salidas de `nmap`, `traceroute` y `tshark`. **Solución:** Emplear `-n` en `nmap`/`traceroute` y `-nn` en `tcpdump`.
3. **Aplicar `transport input ssh` sin haber generado llaves RSA ni `ip domain-name`:** El router sigue bloqueando SSH y al cerrar Telnet puedes perder acceso remoto si la consola física no está disponible. **Solución:** Verificar `show ip ssh` antes de retirar `telnet` de las líneas VTY.
4. **Olvidar `permit tcp ... eq 22` o tráfico de retorno en ACLs de entrada:** Bloquea la administración legítima o las sesiones iniciadas desde el interior si la ACL no contempla flujos establecidos (`established`) o una zona stateful.

---

## Checklist de Dominio y Verificación Rápida

- [ ] Verificas interfaces, puerta de enlace y DNS propios antes de iniciar cualquier reconocimiento.
- [ ] Distingues cuándo `nmap -sn` utiliza solicitudes ARP locales frente a sondas ICMP/TCP L3 y sabes interpretar `open`, `closed` y `filtered` con `--reason`.
- [ ] Diagnosticas saltos con `* * *` mediante `traceroute -T -p 80 -n`.
- [ ] Auditas cabeceras HTTP, vulnerabilidades y rutas ocultas con `curl`, `whatweb`, `nikto` y `gobuster` de forma controlada.
- [ ] Demuestras el riesgo de Telnet/HTTP capturando tramas con `tshark` y aplicas mitigación efectiva en Cisco IOS con `SSHv2` y ACLs extendidas verificando el resultado post-cambio.
