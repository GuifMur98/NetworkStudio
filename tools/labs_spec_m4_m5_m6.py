# -*- coding: utf-8 -*-
"""
Especificación de laboratorios CCNA para Módulos 4, 5 y 6 (Labs 15 al 26)
"""

LABS_M4_M5_M6 = [
    {
        "slug": "lab-15-dhcp-router",
        "order": 15,
        "module": "m04-servicios-ip",
        "title": "Servidor DHCP en un router Cisco",
        "level": "Inicial",
        "duration": 45,
        "summary": "Configura Cisco IOS como servidor DHCPv4 con exclusión de direcciones, pool de red, gateway predeterminado, servidor DNS y verifica las concesiones activas.",
        "examTopics": ["4.1", "4.2"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "R1", "template": "vios-l3", "x": 0, "y": -80},
            {"name": "SW1", "template": "vios-l2", "x": 0, "y": 40},
            {"name": "PC1", "template": "vpcs", "x": -140, "y": 160},
            {"name": "PC2", "template": "vpcs", "x": 140, "y": 160},
        ],
        "links": [
            {"a": "R1", "aPort": 0, "b": "SW1", "bPort": 0},
            {"a": "SW1", "aPort": 1, "b": "PC1", "bPort": 0},
            {"a": "SW1", "aPort": 2, "b": "PC2", "bPort": 0},
        ],
        "addressing": [
            {"device": "R1", "interface": "Gi0/0", "ip": "192.168.10.1/24"},
            {"device": "PC1", "interface": "Ethernet0", "ip": "DHCP Dinámica", "gateway": "192.168.10.1"},
            {"device": "PC2", "interface": "Ethernet0", "ip": "DHCP Dinámica", "gateway": "192.168.10.1"},
        ],
        "tasks": [
            "Configurar la dirección IP 192.168.10.1/24 en la interfaz Gi0/0 de R1.",
            "Excluir las primeras 10 direcciones IP del pool con ip dhcp excluded-address 192.168.10.1 192.168.10.10.",
            "Crear el pool DHCP 'LAN_VENTAS' con network 192.168.10.0 255.255.255.0.",
            "Configurar default-router 192.168.10.1 y dns-server 8.8.8.8 en el pool.",
            "En PC1 y PC2 ejecutar el comando 'ip dhcp' para solicitar dirección automáticamente por DORA.",
            "Verificar las concesiones en R1 con show ip dhcp binding y estadísticas con show ip dhcp pool.",
        ],
        "checks": [
            {"device": "R1", "command": "show ip dhcp pool LAN_VENTAS", "contains": ["192.168.10.0", "255.255.255.0", "Leased addresses"], "points": 25},
            {"device": "R1", "command": "show ip dhcp binding", "contains": ["192.168.10."], "points": 25},
        ],
        "guide": """# Servidor DHCP en un router Cisco

## Objetivos

- Comprender el proceso de 4 pasos de DHCPv4: Discover, Offer, Request, Acknowledge (DORA).
- Excluir direcciones estáticas reservadas para routers, servidores e impresoras.
- Configurar un pool DHCP en Cisco IOS con opciones de default-gateway y DNS.
- Inspeccionar las asignaciones activas de direcciones y la tabla de vinculaciones (*binding*).

## Topología

```text
               [ R1 (Servidor DHCP IOS) ]
                           | Gi0/0 (192.168.10.1/24)
               [      SW1 (Switch)      ]
                  /                  \\
           Gi0/1 /                    \\ Gi0/2
         [ PC1 (DHCP) ]          [ PC2 (DHCP) ]
```

## Direccionamiento

| Elemento | Parámetro |
|---|---|
| Red del Pool | 192.168.10.0/24 |
| Rango Excluido | 192.168.10.1 a 192.168.10.10 |
| Default Gateway | 192.168.10.1 |
| DNS Server | 8.8.8.8 |

## Tareas

### Tarea 1 — Configurar Exclusiones e Interfaz en R1
1. Configura Gi0/0 con 192.168.10.1 255.255.255.0 y enciéndela.
2. Excluye el rango: `ip dhcp excluded-address 192.168.10.1 192.168.10.10`.

### Tarea 2 — Configurar el Pool DHCP
1. Crea el pool: `ip dhcp pool LAN_VENTAS`.
2. Asigna la red: `network 192.168.10.0 255.255.255.0`.
3. Asigna el gateway: `default-router 192.168.10.1`.
4. Asigna el servidor DNS: `dns-server 8.8.8.8`.

### Tarea 3 — Obtención de IP en Clientes
1. En PC1 ejecuta: `ip dhcp`. Debe recibir una IP a partir de 192.168.10.11.
2. En PC2 ejecuta: `ip dhcp`. Debe recibir la siguiente IP consecutiva.
3. Haz ping entre PC1 y PC2.

## Verificación

- `show ip dhcp binding` mostrando las direcciones MAC de los clientes asociadas a su IP.
- `show ip dhcp pool LAN_VENTAS` verificando concesiones activas.

## Preguntas de repaso

1. ¿Por qué es fundamental configurar `ip dhcp excluded-address` antes de levantar las interfaces del pool?
   *Para evitar que el router asigne por DHCP direcciones reservadas a servidores o a la propia interfaz del router, provocando conflictos de IP.*
2. ¿Qué puertos UDP utiliza DHCPv4 para el cliente y el servidor?
   *Puerto UDP 67 (Servidor) y puerto UDP 68 (Cliente).*
3. ¿Cómo detecta un router Cisco un conflicto de direcciones IP antes de entregar una concesión?
   *Envía pings ICMP de prueba antes de emitir la oferta (Offer); si recibe respuesta, marca la IP en la tabla de conflictos.*
""",
        "solution": """# Solución — Servidor DHCP en Router Cisco

## R1

```text
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 ip address 192.168.10.1 255.255.255.0
 no shutdown
exit
ip dhcp excluded-address 192.168.10.1 192.168.10.10
ip dhcp pool LAN_VENTAS
 network 192.168.10.0 255.255.255.0
 default-router 192.168.10.1
 dns-server 8.8.8.8
 domain-name networkstudio.local
 lease 1
end
copy running-config startup-config
```
"""
    },

    {
        "slug": "lab-16-dhcp-relay",
        "order": 16,
        "module": "m04-servicios-ip",
        "title": "DHCP centralizado con agente Relay",
        "level": "Intermedio",
        "duration": 50,
        "summary": "Configura 'ip helper-address' en la interfaz de un router local para reenviar broadcasts DHCP como unicast hacia un servidor DHCP centralizado.",
        "examTopics": ["4.1", "4.2"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "R1-RELAY", "template": "vios-l3", "x": -140, "y": 0},
            {"name": "R2-SERVER", "template": "vios-l3", "x": 140, "y": 0},
            {"name": "SW1", "template": "vios-l2", "x": -140, "y": 120},
            {"name": "PC1", "template": "vpcs", "x": -140, "y": 220},
        ],
        "links": [
            {"a": "R1-RELAY", "aPort": 0, "b": "R2-SERVER", "bPort": 0},
            {"a": "R1-RELAY", "aPort": 1, "b": "SW1", "bPort": 0},
            {"a": "SW1", "aPort": 1, "b": "PC1", "bPort": 0},
        ],
        "addressing": [
            {"device": "R1-RELAY", "interface": "Gi0/0", "ip": "10.0.12.1/30"},
            {"device": "R1-RELAY", "interface": "Gi0/1", "ip": "192.168.20.1/24"},
            {"device": "R2-SERVER", "interface": "Gi0/0", "ip": "10.0.12.2/30"},
            {"device": "R2-SERVER", "interface": "Loopback0", "ip": "10.10.10.1/24"},
            {"device": "PC1", "interface": "Ethernet0", "ip": "DHCP", "gateway": "192.168.20.1"},
        ],
        "tasks": [
            "Configurar direccionamiento IP en los enlaces entre R1-RELAY y R2-SERVER.",
            "Configurar en R2-SERVER el pool DHCP para la red remota 192.168.20.0/24 con default-router 192.168.20.1.",
            "Configurar una ruta estática en R2-SERVER hacia 192.168.20.0/24 vía 10.0.12.1.",
            "Configurar 'ip helper-address 10.0.12.2' en la interfaz Gi0/1 de R1-RELAY.",
            "Solicitar IP por DHCP desde PC1 y verificar que el router relay convierte el broadcast en unicast.",
            "Verificar las concesiones en R2-SERVER con show ip dhcp binding.",
        ],
        "checks": [
            {"device": "R1-RELAY", "command": "show running-config interface GigabitEthernet0/1", "contains": ["ip helper-address 10.0.12.2"], "points": 25},
            {"device": "R2-SERVER", "command": "show ip dhcp binding", "contains": ["192.168.20."], "points": 25},
        ],
        "guide": """# DHCP centralizado con agente Relay

## Objetivos

- Comprender por qué los routers descartan los broadcasts de DHCP (255.255.255.255) por defecto.
- Configurar el comando `ip helper-address` en la interfaz LAN del router de acceso.
- Identificar cómo el agente Relay rellena el campo `giaddr` (Gateway IP Address) para que el servidor elija el pool correcto.
- Centralizar la gestión de direccionamiento en un solo servidor para múltiples sucursales.

## Topología

```text
[PC1 (Cliente LAN 20)] --- [ SW1 ] --- (Gi0/1) [ R1-RELAY ] (Gi0/0) === (Gi0/0) [ R2-SERVER (DHCP Server) ]
                                          helper: 10.0.12.2
```

## Direccionamiento

| Dispositivo | Interfaz | IP | Rol |
|---|---|---|---|
| R1-RELAY | Gi0/0 | 10.0.12.1/30 | WAN hacia servidor |
| R1-RELAY | Gi0/1 | 192.168.20.1/24 | LAN con helper-address |
| R2-SERVER | Gi0/0 | 10.0.12.2/30 | Servidor DHCP |

## Tareas

### Tarea 1 — Configurar el Servidor DHCP en R2
1. Configura Gi0/0 con 10.0.12.2 255.255.255.252.
2. Agrega la ruta de retorno hacia la LAN: `ip route 192.168.20.0 255.255.255.0 10.0.12.1`.
3. Excluye 192.168.20.1 a 192.168.20.10.
4. Crea el pool `REMOTE_LAN`:
   - `network 192.168.20.0 255.255.255.0`
   - `default-router 192.168.20.1`
   - `dns-server 8.8.8.8`

### Tarea 2 — Configurar el Agente Relay en R1
1. Configura Gi0/0 con 10.0.12.1 255.255.255.252.
2. Configura Gi0/1 con 192.168.20.1 255.255.255.0.
3. En Gi0/1 agrega: `ip helper-address 10.0.12.2`.

### Tarea 3 — Verificación en Cliente
1. En PC1 ejecuta `ip dhcp` y confirma que recibe una IP del rango 192.168.20.x y gateway 192.168.20.1.

## Verificación

- `show ip dhcp binding` en R2-SERVER mostrando la IP otorgada.
- Ping desde PC1 a 10.0.12.2.

## Preguntas de repaso

1. ¿Qué puertos y servicios UDP reenvía por defecto el comando `ip helper-address` además de DHCP?
   *Reenvía TFTP (69), DNS (53), Time (37), TACACS (49), NetBIOS name service (137) y NetBIOS datagram (138).*
2. ¿Cómo determina el servidor DHCP remoto cuál pool debe utilizar para responder al cliente?
   *Inspecciona el campo `giaddr` del paquete reenviado por el router relay, el cual contiene la IP de la interfaz que recibió el broadcast.*
3. ¿Qué tipo de paquete genera el router relay para reenviar la petición DHCP?
   *Un paquete Unicast con IP origen de su interfaz LAN y destino la IP del servidor configurada en el helper.*
""",
        "solution": """# Solución — DHCP Relay Agent

## R1-RELAY

```text
enable
configure terminal
hostname R1-RELAY
interface GigabitEthernet0/0
 description WAN a Servidor DHCP
 ip address 10.0.12.1 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/1
 description LAN Clientes
 ip address 192.168.20.1 255.255.255.0
 ip helper-address 10.0.12.2
 no shutdown
end
copy running-config startup-config
```

## R2-SERVER

```text
enable
configure terminal
hostname R2-SERVER
interface GigabitEthernet0/0
 description WAN a Router Relay
 ip address 10.0.12.2 255.255.255.252
 no shutdown
exit
ip route 192.168.20.0 255.255.255.0 10.0.12.1
ip dhcp excluded-address 192.168.20.1 192.168.20.10
ip dhcp pool REMOTE_LAN
 network 192.168.20.0 255.255.255.0
 default-router 192.168.20.1
 dns-server 8.8.8.8
end
copy running-config startup-config
```
"""
    },

    {
        "slug": "lab-17-dhcpv6-stateful",
        "order": 17,
        "module": "m04-servicios-ip",
        "title": "DHCPv6 con estado (Stateful DHCPv6)",
        "level": "Avanzado",
        "duration": 50,
        "summary": "Configura un servidor DHCPv6 Stateful en un router Cisco, ajusta el flag M (Managed Address Configuration) en los Router Advertisements y verifica la asignación dinámica.",
        "examTopics": ["4.3"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "R1", "template": "vios-l3", "x": -140, "y": 0},
            {"name": "PC1", "template": "vpcs", "x": 140, "y": 0},
        ],
        "links": [
            {"a": "R1", "aPort": 0, "b": "PC1", "bPort": 0},
        ],
        "addressing": [
            {"device": "R1", "interface": "Gi0/0", "ip": "2001:db8:acad:1::1/64"},
            {"device": "PC1", "interface": "Ethernet0", "ip": "DHCPv6 Stateful", "gateway": "fe80::1"},
        ],
        "tasks": [
            "Habilitar ipv6 unicast-routing en R1 y configurar Gi0/0 con IP GUA y fe80::1 link-local.",
            "Crear el pool DHCPv6 'IPV6_STATEFUL' con el prefijo address prefix 2001:db8:acad:1::/64 y dns-server.",
            "Vincular el pool DHCPv6 a la interfaz Gi0/0 con ipv6 dhcp server IPV6_STATEFUL.",
            "Configurar el envío del flag M en los Router Advertisements con ipv6 nd managed-config-flag.",
            "En PC1 ejecutar 'ip dhcp' para solicitar dirección IPv6 por DHCPv6.",
            "Verificar la tabla de concesiones en R1 con show ipv6 dhcp binding.",
        ],
        "checks": [
            {"device": "R1", "command": "show ipv6 dhcp pool", "contains": ["2001:DB8:ACAD:1::/64", "Active clients"], "points": 25},
            {"device": "R1", "command": "show ipv6 dhcp binding", "contains": ["2001:DB8:ACAD:1:"], "points": 25},
        ],
        "guide": """# DHCPv6 con estado (Stateful DHCPv6)

## Objetivos

- Diferenciar entre SLAAC, Stateless DHCPv6 y Stateful DHCPv6.
- Manipular los flags M (Managed) y O (Other) en los mensajes ICMPv6 Router Advertisement (RA).
- Configurar un pool DHCPv6 con estado que mantiene un registro de las direcciones asignadas (IA_NA).
- Comprobar la concesión dinámica de direcciones IPv6 y parámetros de red.

## Topología

```text
[ R1 (Servidor DHCPv6 Stateful) ] (Gi0/0) ======= (Eth0) [ PC1 (Cliente IPv6) ]
```

## Direccionamiento

| Dispositivo | Interfaz | IPv6 GUA | Link-Local |
|---|---|---|---|
| R1 | Gi0/0 | 2001:db8:acad:1::1/64 | fe80::1 |
| PC1 | Eth0 | Asignada por DHCPv6 | Auto |

## Tareas

### Tarea 1 — Configurar el Router
1. Habilita `ipv6 unicast-routing`.
2. Crea el pool DHCPv6:
   - `ipv6 dhcp pool IPV6_STATEFUL`
   - `address prefix 2001:db8:acad:1::/64`
   - `dns-server 2001:4860:4860::8888`
   - `domain-name cisco.local`
3. Entra a `interface GigabitEthernet0/0`:
   - `ipv6 address 2001:db8:acad:1::1/64`
   - `ipv6 address fe80::1 link-local`
   - `ipv6 dhcp server IPV6_STATEFUL`
   - `ipv6 nd managed-config-flag`
   - `no shutdown`

### Tarea 2 — Obtención de IP en PC1
1. En PC1 ejecuta: `ip dhcp -6` (o `ip dhcp`).
2. Comprueba con `show ip` que la dirección pertenezca al pool 2001:db8:acad:1::/64.

## Verificación

- `show ipv6 dhcp binding` mostrando el DUID del cliente y la dirección asignada.
- Ping desde PC1 a 2001:db8:acad:1::1.

## Preguntas de repaso

1. ¿Qué indica el flag M (Managed Address Configuration) en un mensaje RA de IPv6?
   *Indica a los hosts receptores que deben obtener su dirección IPv6 Global Unicast a través de un servidor DHCPv6 con estado.*
2. ¿Qué mensajes de 4 pasos utiliza DHCPv6 equivalentes a DORA de IPv4?
   *Solicit, Advertise, Request, Reply (SARR).*
3. ¿Qué dirección de multicast de todos los agentes/servidores DHCPv6 utiliza el cliente para enviar el mensaje Solicit?
   *FF02::1:2 (All-DHCPv6-Servers-and-Relay-Agents).*
""",
        "solution": """# Solución — DHCPv6 Stateful

## R1

```text
enable
configure terminal
hostname R1
ipv6 unicast-routing
ipv6 dhcp pool IPV6_STATEFUL
 address prefix 2001:db8:acad:1::/64
 dns-server 2001:4860:4860::8888
 domain-name cisco.local
exit
interface GigabitEthernet0/0
 description LAN DHCPv6
 ipv6 address 2001:db8:acad:1::1/64
 ipv6 address fe80::1 link-local
 ipv6 dhcp server IPV6_STATEFUL
 ipv6 nd managed-config-flag
 no shutdown
end
copy running-config startup-config
```
"""
    },

    {
        "slug": "lab-18-nat-overload-pat",
        "order": 18,
        "module": "m04-servicios-ip",
        "title": "NAT Overload (Port Address Translation - PAT)",
        "level": "Intermedio",
        "duration": 50,
        "summary": "Configura Network Address Translation con sobrecarga (PAT) en el router de frontera para compartir una única IP pública hacia Internet.",
        "examTopics": ["4.4"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "R1", "template": "vios-l3", "x": -140, "y": 0},
            {"name": "ISP", "template": "vios-l3", "x": 140, "y": 0},
            {"name": "SW1", "template": "vios-l2", "x": -140, "y": 120},
            {"name": "PC1", "template": "vpcs", "x": -220, "y": 220},
            {"name": "PC2", "template": "vpcs", "x": -60, "y": 220},
        ],
        "links": [
            {"a": "R1", "aPort": 0, "b": "ISP", "bPort": 0},
            {"a": "R1", "aPort": 1, "b": "SW1", "bPort": 0},
            {"a": "SW1", "aPort": 1, "b": "PC1", "bPort": 0},
            {"a": "SW1", "aPort": 2, "b": "PC2", "bPort": 0},
        ],
        "addressing": [
            {"device": "R1", "interface": "Gi0/0", "ip": "203.0.113.2/30"},
            {"device": "R1", "interface": "Gi0/1", "ip": "192.168.1.1/24"},
            {"device": "ISP", "interface": "Gi0/0", "ip": "203.0.113.1/30"},
            {"device": "ISP", "interface": "Loopback0", "ip": "8.8.8.8/32"},
            {"device": "PC1", "interface": "Ethernet0", "ip": "192.168.1.10/24", "gateway": "192.168.1.1"},
            {"device": "PC2", "interface": "Ethernet0", "ip": "192.168.1.20/24", "gateway": "192.168.1.1"},
        ],
        "tasks": [
            "Configurar direccionamiento IP en R1 e ISP según la topología.",
            "Configurar una ruta por defecto en R1 hacia el ISP (0.0.0.0/0 vía 203.0.113.1).",
            "Definir las interfaces NAT: 'ip nat inside' en Gi0/1 y 'ip nat outside' en Gi0/0 de R1.",
            "Crear la ACL estándar 1 permitiendo la subred interna 192.168.1.0/24.",
            "Configurar la regla de traducción PAT con sobrecarga: ip nat inside source list 1 interface Gi0/0 overload.",
            "Hacer ping desde PC1 y PC2 hacia 8.8.8.8 y verificar las traducciones activas con show ip nat translations.",
        ],
        "checks": [
            {"device": "R1", "command": "show ip nat statistics", "contains": ["Total active translations", "GigabitEthernet0/1", "GigabitEthernet0/0"], "points": 25},
            {"device": "R1", "command": "show running-config | include ip nat inside source", "contains": ["list 1 interface GigabitEthernet0/0 overload"], "points": 25},
        ],
        "guide": """# NAT Overload (PAT)

## Objetivos

- Diferenciar entre NAT estático, NAT dinámico y PAT (NAT Overload).
- Configurar interfaces internas (`inside`) y externas (`outside`).
- Crear una Lista de Control de Acceso (ACL) para identificar el tráfico a traducir.
- Habilitar la traducción de puertos con la palabra clave `overload`.
- Interpretar la tabla de traducciones NAT y estadísticas de tráfico.

## Topología

```text
[PC1 (192.168.1.10)] --- [ SW1 ] --- (Gi0/1 Inside) [   R1   ] (Gi0/0 Outside) === [ ISP ] --- (Lo0: 8.8.8.8)
[PC2 (192.168.1.20)] ---/                          (PAT Overload)
```

## Direccionamiento

| Dispositivo | Interfaz | IP | Rol NAT |
|---|---|---|---|
| R1 | Gi0/0 | 203.0.113.2/30 | NAT Outside |
| R1 | Gi0/1 | 192.168.1.1/24 | NAT Inside |
| ISP | Gi0/0 | 203.0.113.1/30 | ISP Gateway |
| ISP | Lo0 | 8.8.8.8/32 | Servidor Destino |

## Tareas

### Tarea 1 — Configuración Básica y Rutas
1. Configura IPs en R1 e ISP. En ISP crea Loopback0 con 8.8.8.8/32.
2. En R1 agrega la ruta por defecto: `ip route 0.0.0.0 0.0.0.0 203.0.113.1`.

### Tarea 2 — Configuración de PAT en R1
1. Designa el rol de las interfaces:
   - `interface GigabitEthernet0/1` -> `ip nat inside`
   - `interface GigabitEthernet0/0` -> `ip nat outside`
2. Crea la ACL que autoriza la LAN interna:
   - `access-list 1 permit 192.168.1.0 0.0.0.255`
3. Aplica la regla con sobrecarga:
   - `ip nat inside source list 1 interface GigabitEthernet0/0 overload`

### Tarea 3 — Verificación
1. En PC1: `ping 8.8.8.8`.
2. En PC2: `ping 8.8.8.8`.
3. En R1 ejecuta: `show ip nat translations`.

## Verificación

- `show ip nat translations` mostrando cómo PC1 y PC2 comparten la IP pública 203.0.113.2 con diferentes números de puerto TCP/UDP o IDs de ICMP.
- `show ip nat statistics` confirmando aciertos (*hits*) de traducción.

## Preguntas de repaso

1. ¿Cómo distingue PAT el tráfico de retorno hacia hosts internos que comparten una misma IP pública?
   *Asigna un número de puerto de capa de transporte (TCP/UDP) único a cada sesión interna.*
2. ¿Por qué el ISP no necesita una ruta de retorno hacia 192.168.1.0/24 en este laboratorio?
   *Porque todos los paquetes salen con la IP origen pública 203.0.113.2, la cual pertenece a la subred compartida del enlace punto a punto con el ISP.*
3. ¿Cuál es el límite teórico aproximado de conexiones concurrentes en PAT por cada IP pública?
   *Aproximadamente 65,000 puertos por protocolo (TCP y UDP).*
""",
        "solution": """# Solución — NAT Overload (PAT)

## R1

```text
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 description WAN al ISP
 ip address 203.0.113.2 255.255.255.252
 ip nat outside
 no shutdown
exit
interface GigabitEthernet0/1
 description LAN Interna
 ip address 192.168.1.1 255.255.255.0
 ip nat inside
 no shutdown
exit
ip route 0.0.0.0 0.0.0.0 203.0.113.1
access-list 1 permit 192.168.1.0 0.0.0.255
ip nat inside source list 1 interface GigabitEthernet0/0 overload
end
copy running-config startup-config
```

## ISP

```text
enable
configure terminal
hostname ISP
interface GigabitEthernet0/0
 ip address 203.0.113.1 255.255.255.252
 no shutdown
exit
interface Loopback0
 ip address 8.8.8.8 255.255.255.255
 no shutdown
end
copy running-config startup-config
```
"""
    },

    {
        "slug": "lab-19-gestion-ntp-snmp-syslog",
        "order": 19,
        "module": "m04-servicios-ip",
        "title": "Servicios de gestión: NTP, SNMP y Syslog",
        "level": "Inicial",
        "duration": 45,
        "summary": "Configura sincronización de tiempo con NTP, registro centralizado de eventos con Syslog y monitoreo de red con SNMPv2c/v3 en routers Cisco.",
        "examTopics": ["4.5", "4.6", "4.7"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "R1", "template": "vios-l3", "x": -140, "y": 0},
            {"name": "R2-MGMT", "template": "vios-l3", "x": 140, "y": 0},
        ],
        "links": [
            {"a": "R1", "aPort": 0, "b": "R2-MGMT", "bPort": 0},
        ],
        "addressing": [
            {"device": "R1", "interface": "Gi0/0", "ip": "192.168.1.1/24"},
            {"device": "R2-MGMT", "interface": "Gi0/0", "ip": "192.168.1.100/24"},
            {"device": "R2-MGMT", "interface": "Loopback0", "ip": "10.10.10.10/32"},
        ],
        "tasks": [
            "Configurar a R2-MGMT como servidor NTP maestro con ntp master 2.",
            "Configurar a R1 como cliente NTP apuntando a R2-MGMT con ntp server 192.168.1.100.",
            "Configurar marcas de tiempo detalladas en R1 con service timestamps log datetime msec.",
            "Configurar registro Syslog remoto en R1 apuntando al servidor con logging host 192.168.1.100 y nivel trap warnings.",
            "Configurar comunidad SNMPv2c de solo lectura 'publicRO' y de lectura/escritura 'adminRW'.",
            "Verificar la sincronización con show ntp status y el registro de eventos con show logging.",
        ],
        "checks": [
            {"device": "R1", "command": "show ntp associations", "contains": ["192.168.1.100"], "points": 20},
            {"device": "R1", "command": "show running-config | include logging", "contains": ["logging host 192.168.1.100"], "points": 15},
            {"device": "R1", "command": "show snmp community", "contains": ["publicRO"], "points": 15},
        ],
        "guide": """# Servicios de gestión: NTP, SNMP y Syslog

## Objetivos

- Sincronizar relojes de red mediante Network Time Protocol (NTP) con niveles de stratum.
- Habilitar marcas de tiempo precisas en milisegundos para auditoría forense.
- Enviar mensajes de registro a un servidor Syslog centralizado en función de los niveles de gravedad (0 a 7).
- Habilitar Simple Network Management Protocol (SNMP) con comunidades seguras.

## Topología

```text
[ R1 (Cliente de Gestión) ] ======= Gi0/0 (192.168.1.0/24) ======= [ R2-MGMT (Servidor NTP/Syslog) ]
```

## Direccionamiento

| Dispositivo | Interfaz | IP | Rol |
|---|---|---|---|
| R1 | Gi0/0 | 192.168.1.1/24 | Cliente NTP / Syslog / Agente SNMP |
| R2-MGMT | Gi0/0 | 192.168.1.100/24 | Servidor NTP Master / Servidor Syslog |

## Tareas

### Tarea 1 — Configuración del Servidor NTP en R2-MGMT
1. `ntp master 2`

### Tarea 2 — Configuración de R1
1. Asigna el servidor NTP: `ntp server 192.168.1.100`.
2. Configura timestamps:
   - `service timestamps log datetime msec`
   - `service timestamps debug datetime msec`
3. Configura Syslog remoto:
   - `logging host 192.168.1.100`
   - `logging trap warnings`
4. Configura SNMP:
   - `snmp-server community publicRO RO`
   - `snmp-server location DataCenter-Rack1`
   - `snmp-server contact admin@networkstudio.local`

## Verificación

- `show ntp status` confirmando sincronización (*Clock is synchronized*).
- `show ntp associations` verificando el router R2 como peer activo.
- `show logging` para revisar el búfer de logs y destinos configurados.

## Preguntas de repaso

1. ¿Qué representa el número de Stratum en NTP?
   *La distancia o número de saltos jerárquicos respecto a una fuente de reloj de referencia primaria (Stratum 0, ej. reloj atómico o GPS).*
2. ¿Cuáles son los niveles de severidad de Syslog del 0 al 7?
   *0 Emergency, 1 Alert, 2 Critical, 3 Error, 4 Warning, 5 Notice, 6 Informational, 7 Debugging.*
3. ¿Por qué SNMPv3 es superior a SNMPv2c en entornos corporativos?
   *Porque proporciona autenticación basada en hashes (HMAC-MD5/SHA) y cifrado de privacidad (DES/AES), mientras que v2c envía la comunidad en texto claro.*
""",
        "solution": """# Solución — NTP, SNMP y Syslog

## R1

```text
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 ip address 192.168.1.1 255.255.255.0
 no shutdown
exit
ntp server 192.168.1.100
service timestamps log datetime msec
service timestamps debug datetime msec
logging host 192.168.1.100
logging trap warnings
snmp-server community publicRO RO
snmp-server location DataCenter-Rack1
snmp-server contact admin@networkstudio.local
end
copy running-config startup-config
```

## R2-MGMT

```text
enable
configure terminal
hostname R2-MGMT
interface GigabitEthernet0/0
 ip address 192.168.1.100 255.255.255.0
 no shutdown
exit
ntp master 2
end
copy running-config startup-config
```
"""
    },

    {
        "slug": "lab-20-acl-extendida",
        "order": 20,
        "module": "m05-seguridad",
        "title": "Listas de control de acceso extendidas",
        "level": "Intermedio",
        "duration": 50,
        "summary": "Crea y aplica una ACL extendida nombrada para filtrar selectivamente tráfico web HTTP/HTTPS e ICMP según dirección origen, destino y puerto de capa 4.",
        "examTopics": ["5.1", "5.2"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "R1", "template": "vios-l3", "x": 0, "y": 0},
            {"name": "SW1", "template": "vios-l2", "x": -160, "y": 120},
            {"name": "PC1", "template": "vpcs", "x": -240, "y": 220},
            {"name": "PC2", "template": "vpcs", "x": -80, "y": 220},
            {"name": "SERVER", "template": "vios-l3", "x": 160, "y": 0},
        ],
        "links": [
            {"a": "R1", "aPort": 0, "b": "SERVER", "bPort": 0},
            {"a": "R1", "aPort": 1, "b": "SW1", "bPort": 0},
            {"a": "SW1", "aPort": 1, "b": "PC1", "bPort": 0},
            {"a": "SW1", "aPort": 2, "b": "PC2", "bPort": 0},
        ],
        "addressing": [
            {"device": "R1", "interface": "Gi0/0", "ip": "172.16.1.1/24"},
            {"device": "R1", "interface": "Gi0/1", "ip": "192.168.1.1/24"},
            {"device": "SERVER", "interface": "Gi0/0", "ip": "172.16.1.10/24"},
            {"device": "PC1", "interface": "Ethernet0", "ip": "192.168.1.10/24", "gateway": "192.168.1.1"},
            {"device": "PC2", "interface": "Ethernet0", "ip": "192.168.1.20/24", "gateway": "192.168.1.1"},
        ],
        "tasks": [
            "Configurar direccionamiento IP y rutas en R1 y SERVER.",
            "Crear una ACL extendida nombrada 'FILTRO_SERVIDORES' en R1.",
            "Regla 1: Permitir tráfico web HTTP (puerto 80) y HTTPS (puerto 443) desde toda la LAN 192.168.1.0/24 hacia SERVER (172.16.1.10).",
            "Regla 2: Permitir tráfico ICMP (echo, echo-reply) únicamente desde el host administrativo PC1 (192.168.1.10).",
            "Regla 3: Denegar explícitamente cualquier otro tráfico con registro (deny ip any any log).",
            "Aplicar la ACL en la dirección adecuada (inbound en Gi0/1 o outbound en Gi0/0).",
            "Verificar con pings y show access-lists los contadores de coincidencias (matches).",
        ],
        "checks": [
            {"device": "R1", "command": "show access-lists FILTRO_SERVIDORES", "contains": ["permit tcp 192.168.1.0 0.0.0.255 host 172.16.1.10 eq www", "permit icmp host 192.168.1.10 host 172.16.1.10"], "points": 30},
            {"device": "R1", "command": "show running-config interface GigabitEthernet0/1", "contains": ["ip access-group FILTRO_SERVIDORES in"], "points": 20},
        ],
        "guide": """# Listas de control de acceso extendidas

## Objetivos

- Diferenciar entre ACLs estándar (1-99, evalúan solo origen) y extendidas (100-199, evalúan origen, destino, protocolo y puertos).
- Configurar una ACL extendida nombrada con sintaxis moderna de Cisco IOS.
- Aplicar la regla de diseño recomendada por Cisco: *"Colocar las ACLs extendidas lo más cerca posible del origen del tráfico"*.
- Analizar el comportamiento del *implicit deny any* al final de toda lista.

## Topología

```text
[PC1 (192.168.1.10)] --- [ SW1 ] --- (Gi0/1 Inbound ACL) [   R1   ] (Gi0/0) --- [ SERVER (172.16.1.10) ]
[PC2 (192.168.1.20)] ---/
```

## Direccionamiento

| Dispositivo | Interfaz | IP | Rol |
|---|---|---|---|
| PC1 | Eth0 | 192.168.1.10/24 | Admin (Acceso Web + Ping) |
| PC2 | Eth0 | 192.168.1.20/24 | Usuario (Solo Acceso Web) |
| R1 | Gi0/1 | 192.168.1.1/24 | Gateway LAN |
| R1 | Gi0/0 | 172.16.1.1/24 | Enlace a Servidor |
| SERVER | Gi0/0 | 172.16.1.10/24 | Servidor Web |

## Tareas

### Tarea 1 — Creación de la ACL Extendida en R1
1. Ingresa a la configuración de la lista nombrada:
   - `ip access-list extended FILTRO_SERVIDORES`
2. Agrega las declaraciones:
   - `permit tcp 192.168.1.0 0.0.0.255 host 172.16.1.10 eq 80`
   - `permit tcp 192.168.1.0 0.0.0.255 host 172.16.1.10 eq 443`
   - `permit icmp host 192.168.1.10 host 172.16.1.10`
   - `deny ip any any log`

### Tarea 2 — Aplicación a la Interfaz
1. Aplica la ACL lo más cerca del origen para ahorrar recursos del router:
   - `interface GigabitEthernet0/1`
   - `ip access-group FILTRO_SERVIDORES in`

### Tarea 3 — Pruebas de Verificación
1. Ping desde PC1 a 172.16.1.10: Debe responder exitosamente.
2. Ping desde PC2 a 172.16.1.10: Debe fallar (descartado por la regla deny/implicit deny).

## Verificación

- `show access-lists FILTRO_SERVIDORES` para ver el conteo de paquetes coincidentes (*matches*).

## Preguntas de repaso

1. ¿Dónde se recomienda ubicar las ACLs estándar vs las ACLs extendidas?
   *ACLs estándar: lo más cerca posible del destino. ACLs extendidas: lo más cerca posible del origen.*
2. ¿Qué ocurre si un paquete no coincide con ninguna declaración explícita de una ACL?
   *Es descartado por el "Deny Any implícito" que existe automáticamente al final de toda ACL.*
3. ¿Cómo se calculan las wildcard masks empleadas en las ACLs?
   *Restando la máscara de subred de 255.255.255.255 (ej. 255.255.255.255 - 255.255.255.0 = 0.0.0.255).*
""",
        "solution": """# Solución — ACL Extendida

## R1

```text
enable
configure terminal
hostname R1
interface GigabitEthernet0/1
 description LAN Usuarios
 ip address 192.168.1.1 255.255.255.0
 no shutdown
exit
interface GigabitEthernet0/0
 description Red de Servidores
 ip address 172.16.1.1 255.255.255.0
 no shutdown
exit
ip access-list extended FILTRO_SERVIDORES
 remark Permitir trafico Web de la LAN al Servidor
 permit tcp 192.168.1.0 0.0.0.255 host 172.16.1.10 eq www
 permit tcp 192.168.1.0 0.0.0.255 host 172.16.1.10 eq 443
 remark Permitir Ping de administracion solo desde PC1
 permit icmp host 192.168.1.10 host 172.16.1.10
 remark Bloqueo explícito del resto
 deny ip any any log
exit
interface GigabitEthernet0/1
 ip access-group FILTRO_SERVIDORES in
end
copy running-config startup-config
```

## SERVER

```text
enable
configure terminal
hostname SERVER
interface GigabitEthernet0/0
 ip address 172.16.1.10 255.255.255.0
 no shutdown
exit
ip route 0.0.0.0 0.0.0.0 172.16.1.1
end
copy running-config startup-config
```
"""
    },

    {
        "slug": "lab-21-port-security",
        "order": 21,
        "module": "m05-seguridad",
        "title": "Port Security y mitigación en capa 2",
        "level": "Inicial",
        "duration": 40,
        "summary": "Asegura puertos de acceso en un switch Cisco limitando el número máximo de direcciones MAC, habilitando aprendizaje MAC Sticky y configurando acciones de violación.",
        "examTopics": ["5.3", "5.4"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "SW1", "template": "vios-l2", "x": 0, "y": 0},
            {"name": "PC1", "template": "vpcs", "x": -140, "y": 140},
            {"name": "ROUTER-ROQUE", "template": "vpcs", "x": 140, "y": 140},
        ],
        "links": [
            {"a": "SW1", "aPort": 1, "b": "PC1", "bPort": 0},
            {"a": "SW1", "aPort": 2, "b": "ROUTER-ROQUE", "bPort": 0},
        ],
        "addressing": [
            {"device": "SW1", "interface": "VLAN1", "ip": "192.168.1.2/24"},
            {"device": "PC1", "interface": "Ethernet0", "ip": "192.168.1.10/24"},
        ],
        "tasks": [
            "Configurar Gi0/1 en SW1 como puerto estático de acceso (switchport mode access).",
            "Habilitar Port Security en la interfaz con switchport port-security.",
            "Configurar un máximo de 1 dirección MAC permitida (maximum 1).",
            "Habilitar aprendizaje dinámico persistente con switchport port-security mac-address sticky.",
            "Configurar el modo de violación como 'restrict' o 'shutdown'.",
            "Generar tráfico desde PC1 para que SW1 aprenda su MAC sticky.",
            "Verificar el estado del puerto con show port-security interface GigabitEthernet0/1.",
        ],
        "checks": [
            {"device": "SW1", "command": "show port-security interface GigabitEthernet0/1", "contains": ["Port Security              : Enabled", "Port Status                : Secure", "Violation Mode             : Restrict"], "points": 30},
            {"device": "SW1", "command": "show port-security address", "contains": ["Sticky", "Gi0/1"], "points": 20},
        ],
        "guide": """# Port Security y mitigación en capa 2

## Objetivos

- Mitigar ataques de agotamiento de tabla CAM (*MAC flooding*).
- Habilitar y configurar Port Security en puertos de acceso en Cisco IOS.
- Analizar los métodos de asignación de MAC: Estática, Dinámica y Sticky.
- Diferenciar los tres modos de violación: Protect, Restrict y Shutdown.

## Topología

```text
[ PC1 (Dispositivo Legítimo) ] --- Gi0/1 (Port Security Sticky) [ SW1 (Catalyst L2) ]
```

## Direccionamiento

| Dispositivo | Interfaz | IP |
|---|---|---|
| SW1 | SVI VLAN 1 | 192.168.1.2/24 |
| PC1 | Eth0 | 192.168.1.10/24 |

## Tareas

### Tarea 1 — Configuración en SW1
1. Ingresa a la interfaz Gi0/1:
   - `switchport mode access`
   - `switchport port-security`
   - `switchport port-security maximum 1`
   - `switchport port-security mac-address sticky`
   - `switchport port-security violation restrict`

### Tarea 2 — Aprendizaje y Verificación
1. En PC1 envía un ping o tráfico ARP: `ping 192.168.1.2`.
2. En SW1 ejecuta `show port-security address` para ver la MAC registrada en la configuración activa.

## Verificación

- `show port-security interface GigabitEthernet0/1` confirmando que Port Security está Enabled y la MAC aprendida.

## Preguntas de repaso

1. ¿Qué diferencia al modo de violación `restrict` del modo `protect`?
   *Ambos descartan el tráfico no autorizado, pero `restrict` incrementa el contador de violaciones y envía un trap SNMP y mensaje Syslog.*
2. ¿Qué ocurre en el modo de violación `shutdown` por defecto?
   *El puerto se apaga de inmediato y entra en estado `err-disabled`, requiriendo intervención administrativa o errdisable recovery.*
3. ¿Por qué es muy útil la opción `mac-address sticky`?
   *Aprende dinámicamente la MAC del primer equipo conectado y la guarda en la running-config, pudiendo persistir en la startup-config con copy run start.*
""",
        "solution": """# Solución — Port Security

## SW1

```text
enable
configure terminal
hostname SW1
interface GigabitEthernet0/1
 switchport mode access
 switchport access vlan 1
 switchport port-security
 switchport port-security maximum 1
 switchport port-security mac-address sticky
 switchport port-security violation restrict
 no shutdown
end
copy running-config startup-config
```
"""
    },

    {
        "slug": "lab-22-acceso-remoto-ssh",
        "order": 22,
        "module": "m05-seguridad",
        "title": "Acceso remoto seguro con SSH",
        "level": "Inicial",
        "duration": 40,
        "summary": "Reemplaza el protocolo inseguro Telnet implementando SSH versión 2 con par de llaves criptográficas RSA de 2048 bits, usuario local cifrado y control de líneas VTY.",
        "examTopics": ["5.5"],
        "credentials": {"enable": "class", "line": "cisco", "user": "admin", "pass": "Cisco123!"},
        "devices": [
            {"name": "R1", "template": "vios-l3", "x": -140, "y": 0},
            {"name": "PC1", "template": "vpcs", "x": 140, "y": 0},
        ],
        "links": [
            {"a": "R1", "aPort": 0, "b": "PC1", "bPort": 0},
        ],
        "addressing": [
            {"device": "R1", "interface": "Gi0/0", "ip": "192.168.1.1/24"},
            {"device": "PC1", "interface": "Ethernet0", "ip": "192.168.1.10/24", "gateway": "192.168.1.1"},
        ],
        "tasks": [
            "Configurar hostname R1 y un nombre de dominio IP con ip domain-name networkstudio.local.",
            "Crear un usuario administrativo local con contraseña segura con algoritmo scrypt: username admin algorithm-type scrypt secret Cisco123!.",
            "Generar un par de llaves asimétricas RSA de 2048 bits con crypto key generate rsa modulus 2048.",
            "Forzar el uso de SSH versión 2 con ip ssh version 2.",
            "Configurar las líneas VTY 0 a 4 para autenticación local (login local) y restringir el transporte solo a SSH (transport input ssh).",
            "Verificar la configuración con show ip ssh y comprobar la conexión SSH.",
        ],
        "checks": [
            {"device": "R1", "command": "show ip ssh", "contains": ["SSH Enabled - version 2.0", "Authentication timeout", "Authentication retries"], "points": 30},
            {"device": "R1", "command": "show running-config | section line vty", "contains": ["transport input ssh", "login local"], "points": 20},
        ],
        "guide": """# Acceso remoto seguro con SSH

## Objetivos

- Explicar las vulnerabilidades inherentes a Telnet (tráfico en texto claro).
- Configurar Secure Shell (SSHv2) en Cisco IOS.
- Generar llaves criptográficas RSA con longitud segura (2048 bits).
- Proteger las líneas VTY forzando `transport input ssh`.

## Topología

```text
[ PC1 (Cliente SSH) ] ======= Gi0/0 (192.168.1.0/24) ======= [ R1 (Servidor SSHv2) ]
```

## Direccionamiento

| Dispositivo | Interfaz | IP |
|---|---|---|
| R1 | Gi0/0 | 192.168.1.1/24 |
| PC1 | Eth0 | 192.168.1.10/24 |

## Tareas

### Tarea 1 — Prerrequisitos de SSH en R1
1. Asigna el hostname: `hostname R1`.
2. Asigna el dominio: `ip domain-name networkstudio.local`.
3. Crea el usuario con secret: `username admin privilege 15 algorithm-type scrypt secret Cisco123!`.

### Tarea 2 — Generación de Llaves y Versión
1. Genera las claves RSA: `crypto key generate rsa modulus 2048`.
2. Fuerza versión 2: `ip ssh version 2`.
3. Ajusta timeout a 60s: `ip ssh time-out 60`.

### Tarea 3 — Asegurar Líneas VTY
1. Accede a las líneas VTY:
   - `line vty 0 4`
   - `transport input ssh`
   - `login local`

## Verificación

- `show ip ssh` mostrando versión 2.0 activa.
- Conexión SSH validando usuario y contraseña cifrados.

## Preguntas de repaso

1. ¿Por qué es requisito configurar un `hostname` y un `ip domain-name` antes de generar las claves RSA?
   *Porque el nombre completo de la llave pública se compone de la concatenación `<hostname>.<domain-name>`.*
2. ¿Qué ocurre si un usuario intenta conectarse por Telnet a un router configurado con `transport input ssh`?
   *El router rechaza inmediatamente la conexión TCP en el puerto 23 con el mensaje "Connection refused by remote host".*
3. ¿Cuál es el puerto TCP estándar de escucha para SSH?
   *El puerto TCP 22.*
""",
        "solution": """# Solución — SSHv2 Seguro

## R1

```text
enable
configure terminal
hostname R1
ip domain-name networkstudio.local
username admin privilege 15 algorithm-type scrypt secret Cisco123!
crypto key generate rsa modulus 2048
ip ssh version 2
ip ssh time-out 60
ip ssh authentication-retries 3
interface GigabitEthernet0/0
 ip address 192.168.1.1 255.255.255.0
 no shutdown
exit
line vty 0 4
 transport input ssh
 login local
 exit
end
copy running-config startup-config
```
"""
    },

    {
        "slug": "lab-23-seguridad-dhcp-snooping-dai",
        "order": 23,
        "module": "m05-seguridad",
        "title": "Seguridad de DHCP y ARP (DHCP Snooping + DAI)",
        "level": "Avanzado",
        "duration": 55,
        "summary": "Mitiga ataques de Rogue DHCP Server y ARP Spoofing/Poisoning implementando DHCP Snooping, puertos confiables y Dynamic ARP Inspection (DAI) en switches Cisco.",
        "examTopics": ["5.6"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "SW1", "template": "vios-l2", "x": 0, "y": 0},
            {"name": "R1-DHCP", "template": "vios-l3", "x": 0, "y": -120},
            {"name": "PC1", "template": "vpcs", "x": -140, "y": 140},
            {"name": "PC2", "template": "vpcs", "x": 140, "y": 140},
        ],
        "links": [
            {"a": "SW1", "aPort": 0, "b": "R1-DHCP", "bPort": 0},
            {"a": "SW1", "aPort": 1, "b": "PC1", "bPort": 0},
            {"a": "SW1", "aPort": 2, "b": "PC2", "bPort": 0},
        ],
        "addressing": [
            {"device": "R1-DHCP", "interface": "Gi0/0", "ip": "192.168.10.1/24"},
            {"device": "PC1", "interface": "Ethernet0", "ip": "DHCP", "gateway": "192.168.10.1"},
            {"device": "PC2", "interface": "Ethernet0", "ip": "DHCP", "gateway": "192.168.10.1"},
        ],
        "tasks": [
            "Habilitar DHCP Snooping globalmente en SW1 con ip dhcp snooping.",
            "Habilitar DHCP Snooping específicamente para la VLAN 10 con ip dhcp snooping vlan 10.",
            "Configurar el puerto Gi0/0 que conecta al servidor legítimo como puerto confiable: ip dhcp snooping trust.",
            "Deshabilitar la inserción de la opción 82 si los clientes no son compatibles con ip dhcp snooping information option (o no ip dhcp snooping information option).",
            "Habilitar Dynamic ARP Inspection para la VLAN 10 con ip arp inspection vlan 10.",
            "Configurar Gi0/0 como puerto confiable para ARP con ip arp inspection trust.",
            "Verificar la base de datos de vinculaciones con show ip dhcp snooping binding y estadísticas con show ip arp inspection.",
        ],
        "checks": [
            {"device": "SW1", "command": "show ip dhcp snooping", "contains": ["Switch DHCP snooping is: enabled", "DHCP snooping is configured on following VLANs: 10", "FastEthernet/GigabitEthernet0/0 ... yes"], "points": 25},
            {"device": "SW1", "command": "show ip arp inspection vlan 10", "contains": ["Vlan 10", "Enabled"], "points": 25},
        ],
        "guide": """# Seguridad de DHCP y ARP (DHCP Snooping + DAI)

## Objetivos

- Comprender la amenaza de servidores DHCP no autorizados (*Rogue DHCP Servers*).
- Habilitar DHCP Snooping y clasificar puertos en Confiables (*Trusted*) y No Confiables (*Untrusted*).
- Comprender los ataques de envenenamiento de caché ARP (*ARP Poisoning / Man-in-the-Middle*).
- Implementar Dynamic ARP Inspection (DAI) para interceptar e inspeccionar paquetes ARP contra la tabla de DHCP Snooping.

## Topología

```text
               [ R1-DHCP (Servidor Confiable) ]
                             | Gi0/0 (Puerto TRUSTED)
               [        SW1 (Switch L2)        ]
                  /                         \\
     Gi0/1 (UNTRUSTED)                   Gi0/2 (UNTRUSTED)
                /                             \\
        [ PC1 (Cliente) ]             [ PC2 (Cliente) ]
```

## Tareas

### Tarea 1 — Configuración de DHCP Snooping en SW1
1. Habilita DHCP Snooping: `ip dhcp snooping`.
2. Actívalo en la VLAN: `ip dhcp snooping vlan 10`.
3. En Gi0/0 (hacia R1): `ip dhcp snooping trust`.
4. En interfaces no confiables (Gi0/1 y Gi0/2) limita la tasa para prevenir agotamiento:
   - `ip dhcp snooping limit rate 15`
5. Desactiva opción 82 si no se utiliza relay: `no ip dhcp snooping information option`.

### Tarea 2 — Configuración de Dynamic ARP Inspection (DAI)
1. Activa DAI en la VLAN: `ip arp inspection vlan 10`.
2. En Gi0/0 (hacia el gateway): `ip arp inspection trust`.

## Verificación

- `show ip dhcp snooping` confirmando interfaces confiables.
- `show ip dhcp snooping binding` mostrando las vinculaciones IP-MAC-VLAN aprendidas.
- `show ip arp inspection` para ver paquetes ARP analizados y descartados.

## Preguntas de repaso

1. ¿Qué tipo de mensajes DHCP descartan los puertos "Untrusted" en DHCP Snooping?
   *Descartan mensajes emitidos exclusivamente por servidores DHCP, tales como DHCP Offer, DHCP Acknowledge (ACK) y DHCP NAK.*
2. ¿De dónde obtiene DAI la información legítima para validar las respuestas ARP gratuitas?
   *De la base de datos de vinculaciones construida automáticamente por DHCP Snooping (o de listas ARP ACL estáticas).*
3. ¿Qué mecanismo evita que un atacante genere una denegación de servicio inundando el switch con peticiones ARP?
   *El límite de tasa de paquetes ARP por segundo en puertos untrusted (`ip arp inspection limit rate`).*
""",
        "solution": """# Solución — DHCP Snooping y DAI

## SW1

```text
enable
configure terminal
hostname SW1
vlan 10
 name Datos
exit
interface GigabitEthernet0/0
 description Hacia Servidor DHCP / Gateway
 switchport mode trunk
 switchport trunk encapsulation dot1q
 ip dhcp snooping trust
 ip arp inspection trust
 no shutdown
exit
interface range GigabitEthernet0/1 - 2
 description Puertos de Acceso Clientes
 switchport mode access
 switchport access vlan 10
 ip dhcp snooping limit rate 15
 no shutdown
exit
ip dhcp snooping
ip dhcp snooping vlan 10
no ip dhcp snooping information option
ip arp inspection vlan 10
end
copy running-config startup-config
```
"""
    },

    {
        "slug": "lab-24-integrador-subnetting-estaticas-acls",
        "order": 24,
        "module": "m06-automatizacion",
        "title": "Integrador 1: Subnetting, Rutas Estáticas y ACLs",
        "level": "Avanzado",
        "duration": 60,
        "summary": "Desafío integrador de arquitectura empresarial: división de subredes VLSM, enrutamiento estático bidireccional con redundancia y políticas de filtrado ACL para DMZ y usuarios.",
        "examTopics": ["1.4", "3.1", "5.2"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "HQ-R1", "template": "vios-l3", "x": -160, "y": 0},
            {"name": "BRANCH-R2", "template": "vios-l3", "x": 160, "y": 0},
            {"name": "SW1", "template": "vios-l2", "x": -160, "y": 140},
            {"name": "SW2", "template": "vios-l2", "x": 160, "y": 140},
            {"name": "ADMIN-PC", "template": "vpcs", "x": -160, "y": 260},
            {"name": "SERVER-DMZ", "template": "vios-l3", "x": 160, "y": 260},
        ],
        "links": [
            {"a": "HQ-R1", "aPort": 0, "b": "BRANCH-R2", "bPort": 0},
            {"a": "HQ-R1", "aPort": 1, "b": "SW1", "bPort": 0},
            {"a": "BRANCH-R2", "aPort": 1, "b": "SW2", "bPort": 0},
            {"a": "SW1", "aPort": 1, "b": "ADMIN-PC", "bPort": 0},
            {"a": "SW2", "aPort": 1, "b": "SERVER-DMZ", "bPort": 0},
        ],
        "addressing": [
            {"device": "HQ-R1", "interface": "Gi0/0", "ip": "10.0.0.1/30"},
            {"device": "HQ-R1", "interface": "Gi0/1", "ip": "172.16.10.1/24"},
            {"device": "BRANCH-R2", "interface": "Gi0/0", "ip": "10.0.0.2/30"},
            {"device": "BRANCH-R2", "interface": "Gi0/1", "ip": "172.16.20.1/24"},
            {"device": "ADMIN-PC", "interface": "Ethernet0", "ip": "172.16.10.10/24", "gateway": "172.16.10.1"},
            {"device": "SERVER-DMZ", "interface": "Gi0/0", "ip": "172.16.20.100/24", "gateway": "172.16.20.1"},
        ],
        "tasks": [
            "Configurar direccionamiento IP completo según la topología y tabla de direcciones.",
            "Configurar enrutamiento estático en HQ-R1 hacia la red de BRANCH-R2 y viceversa.",
            "En BRANCH-R2, configurar una ACL extendida para proteger SERVER-DMZ: permitir tráfico SSH y Web solo desde ADMIN-PC (172.16.10.10).",
            "Denegar todo el tráfico no autorizado y registrar las violaciones en el log.",
            "Verificar conectividad exitosa desde ADMIN-PC hacia SERVER-DMZ en puertos autorizados.",
        ],
        "checks": [
            {"device": "HQ-R1", "command": "show ip route static", "contains": ["172.16.20.0/24", "10.0.0.2"], "points": 20},
            {"device": "BRANCH-R2", "command": "show ip route static", "contains": ["172.16.10.0/24", "10.0.0.1"], "points": 20},
            {"device": "BRANCH-R2", "command": "show access-lists", "contains": ["permit tcp host 172.16.10.10 host 172.16.20.100"], "points": 10},
        ],
        "guide": """# Integrador 1: Subnetting, Rutas Estáticas y ACLs

## Objetivos

- Integrar conceptos de direccionamiento IPv4 con cálculo de subredes.
- Desplegar topología WAN y LAN interconectando Sede Central (HQ) y Sucursal (Branch).
- Aplicar listas de control de acceso para proteger servidores críticos en la DMZ.
- Validar conectividad y políticas de seguridad extremo a extremo.

## Topología

```text
[ ADMIN-PC (172.16.10.10) ] --- [ SW1 ] --- [ HQ-R1 ] ===== WAN (10.0.0.0/30) ===== [ BRANCH-R2 ] --- [ SW2 ] --- [ SERVER-DMZ (172.16.20.100) ]
```

## Direccionamiento

| Dispositivo | Interfaz | IP |
|---|---|---|
| HQ-R1 | Gi0/0 | 10.0.0.1/30 |
| HQ-R1 | Gi0/1 | 172.16.10.1/24 |
| BRANCH-R2 | Gi0/0 | 10.0.0.2/30 |
| BRANCH-R2 | Gi0/1 | 172.16.20.1/24 |
| ADMIN-PC | Eth0 | 172.16.10.10/24 |
| SERVER-DMZ | Gi0/0 | 172.16.20.100/24 |

## Tareas

### Tarea 1 — Configuración de Interfaces y Rutas
1. Configura direccionamiento en HQ-R1 y BRANCH-R2.
2. Agrega rutas estáticas cruzadas:
   - En HQ-R1: `ip route 172.16.20.0 255.255.255.0 10.0.0.2`
   - En BRANCH-R2: `ip route 172.16.10.0 255.255.255.0 10.0.0.1`

### Tarea 2 — Políticas de Seguridad ACL
1. En BRANCH-R2 crea la lista extendida `PROTEGER_DMZ`:
   - `permit tcp host 172.16.10.10 host 172.16.20.100 eq 22`
   - `permit tcp host 172.16.10.10 host 172.16.20.100 eq 80`
   - `permit icmp host 172.16.10.10 host 172.16.20.100`
   - `deny ip any any log`
2. Aplica la ACL en la interfaz Gi0/1 en dirección outbound.

## Verificación

- `show ip route static` en ambos routers.
- Ping desde ADMIN-PC hacia SERVER-DMZ.
- `show access-lists` confirmando matches.

## Preguntas de repaso

1. ¿Qué ventaja ofrece colocar la ACL en BRANCH-R2 Gi0/1 en outbound vs Gi0/0 en inbound?
   *Al colocarla en Gi0/1 outbound se inspecciona el tráfico después del proceso de enrutamiento interno, protegiendo exclusivamente la interfaz hacia la DMZ.*
2. ¿Por qué es crucial incluir la directiva `log` en la regla `deny ip any any`?
   *Permite registrar en el servidor Syslog cualquier intento de intrusión no autorizado.*
3. ¿Cómo verificarías rápidamente si una regla de ACL no está recibiendo tráfico?
   *Ejecutando `show access-lists` y observando si el contador de matches permanece en 0.*
""",
        "solution": """# Solución — Integrador 1

## HQ-R1

```text
enable
configure terminal
hostname HQ-R1
interface GigabitEthernet0/0
 ip address 10.0.0.1 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/1
 ip address 172.16.10.1 255.255.255.0
 no shutdown
exit
ip route 172.16.20.0 255.255.255.0 10.0.0.2
end
copy running-config startup-config
```

## BRANCH-R2

```text
enable
configure terminal
hostname BRANCH-R2
interface GigabitEthernet0/0
 ip address 10.0.0.2 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/1
 ip address 172.16.20.1 255.255.255.0
 ip access-group PROTEGER_DMZ out
 no shutdown
exit
ip route 172.16.10.0 255.255.255.0 10.0.0.1
ip access-list extended PROTEGER_DMZ
 permit tcp host 172.16.10.10 host 172.16.20.100 eq 22
 permit tcp host 172.16.10.10 host 172.16.20.100 eq 80
 permit icmp host 172.16.10.10 host 172.16.20.100
 deny ip any any log
end
copy running-config startup-config
```
"""
    },

    {
        "slug": "lab-25-integrador-vtp-stp-ospf",
        "order": 25,
        "module": "m06-automatizacion",
        "title": "Integrador 2: VLANs, Spanning Tree y OSPF",
        "level": "Avanzado",
        "duration": 65,
        "summary": "Desafío de infraestructura de campus con switches de distribución y acceso: configuración de troncales, balanceo con Spanning Tree PVST+ y enrutamiento dinámico OSPFv2.",
        "examTopics": ["2.1", "2.3", "2.4", "3.4"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "DIST-SW1", "template": "vios-l2", "x": -140, "y": -80},
            {"name": "DIST-SW2", "template": "vios-l2", "x": 140, "y": -80},
            {"name": "ACCESS-SW3", "template": "vios-l2", "x": 0, "y": 80},
            {"name": "CORE-R1", "template": "vios-l3", "x": 0, "y": -200},
        ],
        "links": [
            {"a": "DIST-SW1", "aPort": 0, "b": "DIST-SW2", "bPort": 0},
            {"a": "DIST-SW1", "aPort": 1, "b": "ACCESS-SW3", "bPort": 0},
            {"a": "DIST-SW2", "aPort": 1, "b": "ACCESS-SW3", "bPort": 1},
            {"a": "CORE-R1", "aPort": 0, "b": "DIST-SW1", "bPort": 2},
        ],
        "addressing": [
            {"device": "CORE-R1", "interface": "Gi0/0", "ip": "10.0.0.1/30"},
            {"device": "DIST-SW1", "interface": "Gi0/2", "ip": "Capa 3 / SVI 99: 192.168.99.1/24"},
            {"device": "DIST-SW2", "interface": "VLAN99", "ip": "192.168.99.2/24"},
            {"device": "ACCESS-SW3", "interface": "VLAN99", "ip": "192.168.99.3/24"},
        ],
        "tasks": [
            "Configurar enlaces troncales 802.1Q entre todos los switches con VLAN nativa 99.",
            "Crear las VLANs 10 (RRHH) y 20 (TI) en los switches.",
            "Configurar balanceo de carga STP: DIST-SW1 como Root Primario para VLAN 10 y Secundario para VLAN 20.",
            "Configurar DIST-SW2 como Root Primario para VLAN 20 y Secundario para VLAN 10.",
            "Configurar OSPF área 0 entre CORE-R1 y la red de campus.",
            "Verificar con show spanning-tree y show ip ospf neighbor.",
        ],
        "checks": [
            {"device": "DIST-SW1", "command": "show spanning-tree vlan 10", "contains": ["This bridge is the root"], "points": 25},
            {"device": "DIST-SW2", "command": "show spanning-tree vlan 20", "contains": ["This bridge is the root"], "points": 25},
        ],
        "guide": """# Integrador 2: VLANs, Spanning Tree y OSPF

## Objetivos

- Diseñar una topología jerárquica de campus (Distribución y Acceso).
- Configurar enlaces troncales e implementar PVST+ con balanceo de carga entre switches de distribución.
- Integrar la capa de acceso y distribución con el router de núcleo mediante OSPFv2.

## Topología

```text
                     [ CORE-R1 (Núcleo OSPF) ]
                                |
                   [ DIST-SW1 ] === [ DIST-SW2 ]
                   (Root V10)         (Root V20)
                         \\           /
                          [ ACCESS-SW3 ]
```

## Tareas

### Tarea 1 — VLANs y Troncales
1. Configura Gi0/0 y Gi0/1 en todos los switches como trunks 802.1Q nativa 99.
2. Crea VLANs 10, 20 y 99 en los tres switches.

### Tarea 2 — Spanning Tree Load Balancing
1. En DIST-SW1:
   - `spanning-tree vlan 10 root primary` (prioridad 4096)
   - `spanning-tree vlan 20 root secondary` (prioridad 8192)
2. En DIST-SW2:
   - `spanning-tree vlan 20 root primary` (prioridad 4096)
   - `spanning-tree vlan 10 root secondary` (prioridad 8192)

## Verificación

- `show spanning-tree vlan 10` en DIST-SW1 (debe ser root).
- `show spanning-tree vlan 20` en DIST-SW2 (debe ser root).

## Preguntas de repaso

1. ¿Qué beneficio aporta tener raíces distintas de Spanning Tree por cada VLAN?
   *Permite utilizar activamente ambos enlaces de distribución, evitando que un enlace permanezca completamente ocioso para todo el tráfico.*
2. ¿Qué modo STP de Cisco permite instancias independientes por VLAN de forma estándar?
   *MSTP (Multiple Spanning Tree Protocol - IEEE 802.1s) o Rapid-PVST+ (propiedad Cisco).*
""",
        "solution": """# Solución — Integrador 2

## DIST-SW1

```text
enable
configure terminal
hostname DIST-SW1
vlan 10
 name RRHH
vlan 20
 name TI
vlan 99
 name Nativa-Gestion
exit
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 99
 no shutdown
exit
spanning-tree mode pvst
spanning-tree vlan 10 priority 4096
spanning-tree vlan 20 priority 8192
end
copy running-config startup-config
```

## DIST-SW2

```text
enable
configure terminal
hostname DIST-SW2
vlan 10
 name RRHH
vlan 20
 name TI
vlan 99
 name Nativa-Gestion
exit
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 99
 no shutdown
exit
spanning-tree mode pvst
spanning-tree vlan 20 priority 4096
spanning-tree vlan 10 priority 8192
end
copy running-config startup-config
```
"""
    },

    {
        "slug": "lab-26-integrador-sumarizacion-eigrp-nat",
        "order": 26,
        "module": "m06-automatizacion",
        "title": "Integrador 3: Sumarización de rutas y NAT Estático",
        "level": "Avanzado",
        "duration": 65,
        "summary": "Desafío integral de diseño de red WAN: sumarización manual de subredes contiguas, enrutamiento dinámico y publicación de servidores públicos con NAT Estático y PAT.",
        "examTopics": ["1.4", "3.1", "4.4"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "HQ-EDGE", "template": "vios-l3", "x": 0, "y": 0},
            {"name": "ISP", "template": "vios-l3", "x": 160, "y": 0},
            {"name": "INTERNAL-R2", "template": "vios-l3", "x": -160, "y": 0},
            {"name": "WEB-SERVER", "template": "vpcs", "x": 0, "y": 140},
        ],
        "links": [
            {"a": "HQ-EDGE", "aPort": 0, "b": "ISP", "bPort": 0},
            {"a": "HQ-EDGE", "aPort": 1, "b": "INTERNAL-R2", "bPort": 0},
            {"a": "HQ-EDGE", "aPort": 2, "b": "WEB-SERVER", "bPort": 0},
        ],
        "addressing": [
            {"device": "HQ-EDGE", "interface": "Gi0/0", "ip": "203.0.113.2/30"},
            {"device": "HQ-EDGE", "interface": "Gi0/1", "ip": "10.0.12.1/30"},
            {"device": "HQ-EDGE", "interface": "Gi0/2", "ip": "192.168.100.1/24"},
            {"device": "ISP", "interface": "Gi0/0", "ip": "203.0.113.1/30"},
            {"device": "WEB-SERVER", "interface": "Ethernet0", "ip": "192.168.100.50/24", "gateway": "192.168.100.1"},
            {"device": "INTERNAL-R2", "interface": "Loopback0", "ip": "172.16.0.1/24"},
            {"device": "INTERNAL-R2", "interface": "Loopback1", "ip": "172.16.1.1/24"},
            {"device": "INTERNAL-R2", "interface": "Loopback2", "ip": "172.16.2.1/24"},
            {"device": "INTERNAL-R2", "interface": "Loopback3", "ip": "172.16.3.1/24"},
        ],
        "tasks": [
            "Configurar las 4 interfaces Loopback en INTERNAL-R2 (172.16.0.0/24 a 172.16.3.0/24).",
            "Calcular la ruta sumarizada óptima que engloba las 4 subredes (172.16.0.0/22).",
            "Configurar una ruta estática sumarizada en HQ-EDGE hacia 172.16.0.0 255.255.252.0 vía 10.0.12.2.",
            "Configurar ruta por defecto hacia el ISP en HQ-EDGE (0.0.0.0/0 vía 203.0.113.1).",
            "Configurar NAT Estático para publicar el servidor WEB-SERVER: ip nat inside source static 192.168.100.50 203.0.113.3.",
            "Configurar PAT para que los clientes internos salgan a Internet con sobrecarga en Gi0/0.",
            "Verificar traducciones con show ip nat translations y tablas de rutas con show ip route.",
        ],
        "checks": [
            {"device": "HQ-EDGE", "command": "show ip route static", "contains": ["172.16.0.0/22", "0.0.0.0/0"], "points": 30},
            {"device": "HQ-EDGE", "command": "show ip nat translations", "contains": ["203.0.113.3", "192.168.100.50"], "points": 20},
        ],
        "guide": """# Integrador 3: Sumarización de rutas y NAT Estático

## Objetivos

- Calcular la sumarización óptima de prefijos continuos (Supernetting).
- Configurar rutas estáticas sumarizadas para reducir el tamaño de la tabla de enrutamiento.
- Implementar NAT Estático (traducción biunívoca 1 a 1) para publicar servidores internos hacia la red pública.
- Combinar NAT Estático y PAT en el mismo router de borde.

## Topología

```text
[ INTERNAL-R2 (4 Loopbacks: 172.16.0.0/22) ] === [ HQ-EDGE ] === Gi0/0 (WAN) === [ ISP ]
                                                     |
                                            [ WEB-SERVER (NAT Estático) ]
```

## Direccionamiento

| Dispositivo | Interfaz | IP |
|---|---|---|
| HQ-EDGE | Gi0/0 | 203.0.113.2/30 |
| HQ-EDGE | Gi0/1 | 10.0.12.1/30 |
| HQ-EDGE | Gi0/2 | 192.168.100.1/24 |
| ISP | Gi0/0 | 203.0.113.1/30 |
| WEB-SERVER | Eth0 | 192.168.100.50/24 |

## Tareas

### Tarea 1 — Sumarización de Rutas
1. Subredes en INTERNAL-R2:
   - 172.16.0.0/24 (00000000)
   - 172.16.1.0/24 (00000001)
   - 172.16.2.0/24 (00000010)
   - 172.16.3.0/24 (00000011)
2. Los primeros 22 bits son idénticos. Máscara sumarizada: `255.255.252.0` (/22).
3. En HQ-EDGE: `ip route 172.16.0.0 255.255.252.0 10.0.12.2`.

### Tarea 2 — Configuración de NAT Estático
1. En HQ-EDGE:
   - `ip nat inside source static 192.168.100.50 203.0.113.3`
   - Gi0/2: `ip nat inside`
   - Gi0/0: `ip nat outside`

## Verificación

- `show ip route` en HQ-EDGE confirmando la ruta sumarizada `172.16.0.0/22`.
- `show ip nat translations` confirmando la entrada estática permanente.

## Preguntas de repaso

1. ¿Cuál es la diferencia operativa entre NAT Estático y NAT Dinámico/PAT?
   *El NAT Estático crea una asignación fija bidireccional (los hosts externos pueden iniciar conexiones hacia el servidor interno).*
2. ¿Por qué es fundamental que las subredes sean contiguas para poder sumarizarse limpiamente?
   *Para evitar publicar espacio de direcciones que pertenece a otras partes de la red (*blackholing* o ruteo erróneo).*
3. ¿Qué máscara en notación decimal corresponde a un prefijo /22?
   *255.255.252.0 (salto de bloque de 4 en el tercer octeto).*
""",
        "solution": """# Solución — Integrador 3

## HQ-EDGE

```text
enable
configure terminal
hostname HQ-EDGE
interface GigabitEthernet0/0
 description WAN hacia ISP
 ip address 203.0.113.2 255.255.255.252
 ip nat outside
 no shutdown
exit
interface GigabitEthernet0/1
 description Hacia Red Interna
 ip address 10.0.12.1 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/2
 description Red Servidores DMZ
 ip address 192.168.100.1 255.255.255.0
 ip nat inside
 no shutdown
exit
ip route 0.0.0.0 0.0.0.0 203.0.113.1
ip route 172.16.0.0 255.255.252.0 10.0.12.2
ip nat inside source static 192.168.100.50 203.0.113.3
access-list 1 permit 192.168.100.0 0.0.0.255
ip nat inside source list 1 interface GigabitEthernet0/0 overload
end
copy running-config startup-config
```
"""
    }
]
