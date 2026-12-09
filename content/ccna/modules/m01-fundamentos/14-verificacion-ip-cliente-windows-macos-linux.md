---
title: "Verificación IP en Cliente: Windows, macOS, Linux y Flujo de Diagnóstico"
order: 14
duration: 35
objectives:
  - "Inspeccionar dirección IPv4/IPv6, máscara de subred, puerta de enlace predeterminada, servidores DNS y caché ARP en Windows, macOS y Linux."
  - "Interpretar tablas de enrutamiento locales y sockets activos en el sistema operativo cliente mediante utilidades nativas."
  - "Aplicar un flujo metódico de diagnóstico ante fallos reales en cliente: APIPA (169.254.x.x), Link-Local IPv6 (fe80::), mismatch de máscara, ausencia de gateway o fallo DNS."
examTopics: ["1.12", "1.6", "1.10"]
quiz:
  - q: "Un usuario en Windows reporta que no tiene acceso a Internet ni a la red corporativa. Al ejecutar 'ipconfig /all', observas la dirección IPv4 169.254.48.19 con máscara 255.255.0.0 y sin Default Gateway. ¿Cuál es la causa raíz más probable?"
    options:
      - "El cliente intentó obtener configuración por DHCP pero no recibió respuesta de ningún servidor DHCP (APIPA RFC 3927)"
      - "El servidor DNS corporativo no está respondiendo consultas A/AAAA"
      - "La interfaz física Ethernet está conectada en modo Full-Duplex 1000 Mbps"
      - "El router de borde tiene habilitado OSPFv2 en área 0"
    answer: 0
    explain: "El rango 169.254.0.0/16 corresponde a APIPA (Automatic Private IP Addressing). Indica que el cliente no recibió un DHCPOFFER válido por caída del servidor DHCP, falta de ip helper-address, bloqueo en switch/VLAN o fallo de capa 2."
  - q: "¿Qué combinación de comandos en Linux moderno (systemd / NetworkManager) muestra de forma resumida las direcciones IP por interfaz, la tabla de rutas y el estado actual de los servidores DNS?"
    options:
      - "ip -br addr, ip route y resolvectl status"
      - "ipconfig /all, route print y netsh interface ip"
      - "scutil --dns, networksetup -getinfo Wi-Fi y ifconfig en0"
      - "show ip interface brief, show ip route y show hosts"
    answer: 0
    explain: "En distribuciones Linux modernas, iproute2 provee 'ip -br addr' e 'ip route', mientras systemd-resolved utiliza 'resolvectl status' (y NetworkManager provee 'nmcli dev show')."
  - q: "En macOS, necesitas verificar simultáneamente la tabla de enrutamiento IPv4/IPv6 del kernel y los servidores DNS asignados por interfaz y dominio. ¿Qué par de comandos debes ejecutar?"
    options:
      - "netstat -rn y scutil --dns"
      - "arp -a y Test-NetConnection"
      - "ss -tulnp y ip route"
      - "route print y nslookup"
    answer: 0
    explain: "En macOS (basado en BSD/Darwin), 'netstat -rn' imprime la tabla de rutas numérica sin resolver nombres y 'scutil --dns' consulta el subsistema dinámico de resolución DNS."
  - q: "Un host en 192.168.10.25/24 hace ping exitoso a 192.168.10.1 (su gateway) y a 8.8.8.8, pero al abrir cualquier sitio web en el navegador aparece 'DNS_PROBE_FINISHED_NXDOMAIN' o tiempo agotado al resolver nombres. ¿En qué punto de la pila está el problema?"
    options:
      - "La conectividad IP de capa 3 hacia Internet funciona correctamente; el fallo reside exclusivamente en la configuración o alcanzabilidad del servidor DNS"
      - "Falta la ruta por defecto (0.0.0.0/0) en la tabla de enrutamiento del host"
      - "La dirección MAC del gateway está bloqueada por Port Security en el switch"
      - "El cliente tiene asignada una dirección APIPA en lugar de una IP válida"
    answer: 0
    explain: "Si el ping a 8.8.8.8 responde, tanto el enlace local, el ARP del gateway, la máscara y la ruta por defecto operan bien. El fallo está aislado a la resolución de nombres DNS (UDP/TCP 53 o configuración de servidor DNS)."
---

## Para qué sirve este tema

En el examen **CCNA 200-301 v1.1 (Dominio 1.12)** y en cualquier mesa de soporte o centro de operaciones de red (NOC), la mitad de los incidentes comienzan con un usuario afirmando *"no tengo red"* o *"el servidor está caído"*. Antes de tocar un router core o reconfigurar políticas de firewall, un ingeniero de red competente verifica el estado exacto de la pila TCP/IP directamente en el **sistema operativo cliente** (**Windows**, **macOS** o **Linux**).

Dominar las herramientas nativas de cada plataforma permite responder cinco preguntas críticas en menos de sesenta segundos:
1. ¿La interfaz tiene enlace físico (`UP`) y dirección IPv4/IPv6 válida o cayó en **APIPA (`169.254.x.x`)** / **Link-Local (`fe80::`)**?
2. ¿La máscara de subred coincide con el segmento real del gateway?
3. ¿Existe ruta por defecto (`0.0.0.0/0` y `::/0`) apuntando al gateway correcto?
4. ¿El equipo resuelve la dirección MAC del gateway en su caché **ARP / NDP**?
5. ¿Los servidores **DNS** asignados responden consultas UDP/TCP 53 o el fallo es únicamente de resolución de nombres?

## Matriz de Comandos Equivalentes entre Windows, macOS y Linux

Aunque cada sistema operativo tiene su propia pila de utilidades, los conceptos de red subyacentes (IP, máscara, gateway, DNS, ARP, tabla de rutas y puertos en escucha) son idénticos.

| Parámetro a Inspeccionar | Windows (CMD / PowerShell) | macOS (Terminal zsh/bash) | Linux Moderno (iproute2 / systemd / NM) |
| :--- | :--- | :--- | :--- |
| **IP, Máscara, MAC, DHCP y DNS** | `ipconfig /all` | `ifconfig en0` / `networksetup -getinfo Wi-Fi` | `ip -br addr` / `ip addr show` / `nmcli dev show` |
| **Tabla de Enrutamiento (Gateway)** | `route print` / `Get-NetRoute` | `netstat -rn` | `ip route` (IPv4) / `ip -6 route` (IPv6) |
| **Configuración y Caché DNS** | `ipconfig /displaydns` / `Get-DnsClientServerAddress` | `scutil --dns` | `resolvectl status` / `cat /etc/resolv.conf` |
| **Tabla ARP / Vecinos IPv6** | `arp -a` / `Get-NetNeighbor` | `arp -an` / `ndp -an` | `ip neigh show` (o `arp -n`) |
| **Sockets y Puertos Activos** | `netstat -ano` | `lsof -i -P -n` / `netstat -anv` | `ss -tulnp` |
| **Prueba de Conectividad TCP/Puerto** | `Test-NetConnection host -Port 443` | `nc -zv host 443` | `nc -zv host 443` / `ss` / `curl -Iv` |
| **Renovar Concesión DHCP** | `ipconfig /release` && `ipconfig /renew` | `sudo ipconfig set en0 DHCP` | `sudo nmcli con up <perfil>` / `sudo dhclient -r && sudo dhclient` |

## 1. Verificación Completa en Windows (CMD y PowerShell)

En estaciones corporativas Windows, el comando clásico **`ipconfig /all`** sigue siendo el punto de partida más completo porque muestra el estado de DHCP, la dirección física (MAC), la IPv4 preferida, la máscara de subred, la IPv6 Link-Local (`fe80::`), la puerta de enlace, los tiempos de concesión (*Lease Obtained / Expires*) y los servidores DNS. Para auditoría automatizada o pruebas TCP específicas sin depender únicamente de ICMP (`ping`), PowerShell ofrece **`Test-NetConnection`** y **`netsh`**.

```powershell
PS C:\Users\netops> ipconfig /all
Adaptador de Ethernet Ethernet0:
   Sufijo DNS específico para la conexión. . : corp.networkstudio.local
   Descripción . . . . . . . . . . . . . . . : Intel(R) PRO/1000 MT Network Connection
   Dirección física. . . . . . . . . . . . . : 00-50-79-66-68-01
   DHCP habilitado . . . . . . . . . . . . . : sí
   Dirección IPv6 de vínculo local . . . . . : fe80::a812:34ff:fe90:12ab%6(Preferido)
   Dirección IPv4. . . . . . . . . . . . . . : 192.168.10.25(Preferido)
   Máscara de subred . . . . . . . . . . . . : 255.255.255.0
   Concesión obtenida. . . . . . . . . . . . : lunes, 8 de diciembre de 2026 09:00:00
   Puerta de enlace predeterminada . . . . . : 192.168.10.1
   Servidor DHCP . . . . . . . . . . . . . . : 192.168.10.1
   Servidores DNS. . . . . . . . . . . . . . : 10.10.0.53

PS C:\Users\netops> route print -4
Rutas activas:
Destino de red        Máscara de red          Puerta de enlace   Interfaz  Métrica
          0.0.0.0          0.0.0.0      192.168.10.1    192.168.10.25     25
     192.168.10.0    255.255.255.0        En vínculo    192.168.10.25    281

PS C:\Users\netops> arp -a
Interfaz: 192.168.10.25 --- 0x6
  Dirección de Internet          Dirección física      Tipo
  192.168.10.1                   00-1e-bd-4a-11-00     dinámico

PS C:\Users\netops> netsh interface ip show config name="Ethernet0"
PS C:\Users\netops> Test-NetConnection -ComputerName 10.10.0.53 -Port 53 -InformationLevel Detailed
ComputerName            : 10.10.0.53
RemoteAddress           : 10.10.0.53
RemotePort              : 53
InterfaceAlias          : Ethernet0
SourceAddress           : 192.168.10.25
TcpTestSucceeded        : True
```

**Puntos clave al leer la salida de Windows:**
- Si `netsh interface ip` muestra `DHCP enabled: No` y existe una IP antigua de otra oficina, alguien dejó una IP estática manual.
- `Test-NetConnection -Port 443` verifica el handshake TCP completo (`SYN → SYN/ACK → ACK`), evitando falsos negativos cuando un firewall bloquea ICMP Echo Request (`ping`).

## 2. Verificación Completa en macOS (Terminal)

En macOS (arquitectura Darwin/BSD), las interfaces físicas suelen nombrarse `en0` (Wi-Fi en MacBooks modernos o Ethernet integrada) y `en1`/`enX` (adaptadores USB-C Ethernet). A diferencia de Linux, el archivo `/etc/resolv.conf` en macOS es únicamente un artefacto de compatibilidad y **no refleja** siempre los resolvers divididos (*split-DNS* de VPNs); la herramienta autoritativa es **`scutil --dns`**.

```bash
$ ifconfig en0
en0: flags=8863<UP,BROADCAST,SMART,RUNNING,SIMPLEX,MULTICAST> mtu 1500
	ether a4:83:e7:21:9c:40
	inet6 fe80::18a4:22ff:fe77:11c0%en0 prefixlen 64 secured scopeid 0x6
	inet 192.168.10.30 netmask 0xffffff00 broadcast 192.168.10.255
	status: active

$ networksetup -getinfo "Wi-Fi"
DHCP Configuration
IP address: 192.168.10.30
Subnet mask: 255.255.255.0
Router: 192.168.10.1
Client ID:
IPv6: Automatic

$ netstat -rn -f inet
Routing tables
Internet:
Destination        Gateway            Flags               Netif Expire
default            192.168.10.1       UGScg                 en0
192.168.10         link#6             UCS                   en0

$ scutil --dns | head -n 20
DNS configuration
resolver #1
  search domain[0] : corp.networkstudio.local
  nameserver[0] : 10.10.0.53
  if_index : 6 (en0)
  flags    : Request A records
```

Observa cómo `ifconfig en0` expresa la máscara en formato hexadecimal (`0xffffff00` equivale a `255.255.255.0`, es decir `/24`), mientras `networksetup -getinfo Wi-Fi` la traduce directamente a notación decimal punteada y confirma el modo (`DHCP Configuration` vs `Manual`).

## 3. Verificación Completa en Linux (Ubuntu / RHEL)

En distribuciones Linux contemporáneas (Ubuntu Noble 24.04, Debian, Rocky Linux/RHEL 9), herramientas heredadas como `ifconfig` y `netstat` fueron reemplazadas por el conjunto **`iproute2`** (`ip`, `ss`), **`systemd-resolved`** (`resolvectl`) y **`NetworkManager`** (`nmcli`).

```bash
$ ip -br addr
lo               UNKNOWN        127.0.0.1/8 ::1/128
ens3             UP             192.168.10.40/24 fe80::5054:ff:fe12:3456/64

$ ip route
default via 192.168.10.1 dev ens3 proto dhcp src 192.168.10.40 metric 100
192.168.10.0/24 dev ens3 proto kernel scope link src 192.168.10.40 metric 100

$ resolvectl status ens3
Link 2 (ens3)
    Current Scopes: DNS
         Protocols: +DefaultRoute -LLMNR -mDNS -DNSOverTLS DNSSEC=no/unsupported
Current DNS Server: 10.10.0.53
       DNS Servers: 10.10.0.53
        DNS Domain: corp.networkstudio.local

$ nmcli dev show ens3 | grep -E "GENERAL.STATE|IP4.ADDRESS|IP4.GATEWAY|IP4.DNS"
GENERAL.STATE:                          100 (connected)
IP4.ADDRESS[1]:                         192.168.10.40/24
IP4.GATEWAY:                            192.168.10.1
IP4.DNS[1]:                             10.10.0.53

$ ss -tulnp
Netid State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process
udp   UNCONN 0      0      127.0.0.53%lo:53        0.0.0.0:*    users:(("systemd-resolve",pid=612,fd=13))
tcp   LISTEN 0      128    0.0.0.0:22              0.0.0.0:*    users:(("sshd",pid=890,fd=3))
```

## 4. Flujo Metódico de Diagnóstico en Cliente (Escenarios Reales)

Cuando un cliente pierde conectividad, evalúa los síntomas de abajo hacia arriba (Capa 1 → Capa 2 → Capa 3 → DNS) usando la siguiente tabla de diagnóstico:

| Síntoma Observado en el Cliente | Evidencia en Comandos | Causa Raíz Probable | Acción Correctiva |
| :--- | :--- | :--- | :--- |
| **Dirección APIPA `169.254.x.x/16`** (o sin IPv4) | `ipconfig /all`: IP `169.254.x.x`, sin Gateway. `ip -br addr`: solo `fe80::` | Fallo en proceso DHCP **DORA** (servidor caído, pool agotado, falta `ip helper-address` en router o puerto en VLAN equivocada) | Verificar enlace físico, comprobar VLAN de acceso, auditar `show ip dhcp pool` o `ip helper-address` en la SVI/subinterfaz |
| **Solo IPv6 Link-Local `fe80::/10`** | `ip -6 addr`: únicamente `fe80::...`, sin prefijo global `2001:db8:...` | Falta `ipv6 unicast-routing` en router, Router Advertisements (RA) bloqueados por RA Guard o fallo en DHCPv6 | Habilitar `ipv6 unicast-routing`, verificar `show ipv6 interface` y políticas `ipv6 nd raguard` en el switch |
| **Mismatch de Máscara de Subred** | Cliente configurado `/25` (`255.255.255.128`) en una LAN `/24`, o `/16` en lugar de `/24` | Error manual estático o configuración errónea de máscara en el pool DHCP | Si la máscara es demasiado grande (`/16`), el host cree que redes remotas están locales y envía **ARP** en vez de enviar al gateway. Corregir máscara exacta |
| **Sin Default Gateway o Gateway Inalcanzable** | `ip route` sin línea `default via ...` o `arp -a` muestra `(incomplete)` para la IP del gateway | Opción `default-router` omitida en pool DHCP, interfaz del router en `shutdown` o gateway fuera de la subred del host | Añadir `default-router` al pool DHCP; validar que el gateway pertenezca a la misma subred IP y verificar estado `up/up` |
| **Ping a IP funciona, pero fallan URLs** | `ping 8.8.8.8` exitoso, `nslookup` o `scutil --dns` / `resolvectl` da timeout | DNS mal asignado, firewall bloqueando UDP/TCP `53` o caché DNS local corrupta | Corregir `dns-server` en DHCP, probar `Test-NetConnection <DNS> -Port 53` y limpiar caché (`ipconfig /flushdns`) |

### Secuencia Rápida de Aislamiento en 5 Pasos
1. **Verificar capa física y dirección local:** ¿La interfaz está `UP` (`RUNNING`) y tiene IP fuera de `169.254.0.0/16`?
2. **Verificar bucle local (`127.0.0.1` / `::1`):** Confirma que la pila TCP/IP del kernel funciona.
3. **Verificar gateway local (`ping <gateway>` + `arp -a` / `ip neigh`):** Confirma conectividad L2 hacia el router de primer salto y resolución MAC correcta.
4. **Verificar salida externa por IP (`ping 8.8.8.8` / `traceroute`):** Aísla si el enrutamiento y NAT entre subredes funcionan.
5. **Verificar DNS y puerto de aplicación (`nslookup` / `dig` / `Test-NetConnection -Port 443`):** Confirma resolución de nombres y apertura del socket TCP destino.

## Errores comunes

- **Diagnosticar con `ping` a un dominio (`ping google.com`) y concluir que "no hay Internet" cuando falla:** Si el ping por nombre falla por falta de DNS, el alumno asume un fallo de routing o cableado. Siempre prueba primero `ping` a una dirección IP externa conocida (como `8.8.8.8`) para separar fallos de Capa 3 de fallos de DNS.
- **Ignorar la dirección `169.254.x.x` pensando que es una IP privada corporativa válida:** `169.254.0.0/16` (APIPA) nunca se enruta y siempre señala un fallo en la obtención de IP por DHCP; en Linux, la ausencia de IPv4 suele dejar únicamente la dirección IPv6 `fe80::` (Link-Local).
- **Confiar en `/etc/resolv.conf` en sistemas con `systemd-resolved` o en macOS:** En Ubuntu moderno suele apuntar al stub local `127.0.0.53`, ocultando el servidor DNS real; utiliza `resolvectl status` en Linux y `scutil --dns` en macOS.
- **Usar una máscara demasiado amplia (`/16` en una red `/24`):** El cliente asume que direcciones de otras subredes están en su mismo dominio de broadcast y nunca consulta al Default Gateway, provocando fallos de comunicación asimétricos difíciles de detectar sin revisar `ipconfig /all` o `ip addr`.

## Checklist antes de avanzar

- [ ] Sé obtener IP, máscara, MAC, gateway y DNS usando `ipconfig /all` (Windows), `ifconfig`/`networksetup`/`scutil --dns` (macOS) e `ip -br addr`/`ip route`/`resolvectl status`/`nmcli dev show` (Linux).
- [ ] Distingo una dirección APIPA (`169.254.0.0/16`) y una IPv6 Link-Local (`fe80::/10`) frente a direcciones asignadas válidas para tráfico enrutado.
- [ ] Utilizo `arp -a` / `ip neigh`, `route print` / `netstat -rn` / `ip route` y `Test-NetConnection` / `ss -tulnp` para aislar fallos de capa 2, gateway, puertos y DNS.
- [ ] Comprendo cómo un mismatch de máscara de subred o la ausencia de ruta por defecto impiden el tráfico fuera de la LAN local.
