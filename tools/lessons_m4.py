# -*- coding: utf-8 -*-
r"""
Lecciones del Módulo 4: Servicios IP
5 lecciones completas con teoría técnica profunda, tablas Cisco IOS, errores y quizzes.
"""

LESSONS_M4 = [
    {
        "filename": "01-nat-estatico-dinamico-pat.md",
        "content": """---
title: "NAT: Estático, Dinámico y Port Address Translation (PAT)"
order: 1
duration: 45
objectives:
  - "Comprender la necesidad y terminología de Network Address Translation (Inside Local, Inside Global, Outside Local, Outside Global)."
  - "Configurar NAT Estático (1:1), NAT Dinámico con pool de IPs públicas y NAT Overload (PAT) con sobrecarga de interfaz o pool."
  - "Interpretar y depurar la tabla de traducciones con show ip nat translations y debug ip nat."
examTopics: ["4.1", "4.2"]
lab: "lab-18-nat-overload-pat"
quiz:
  - q: "En la terminología Cisco de NAT, ¿qué representa la dirección 'Inside Local'?"
    options:
      - "La dirección IP privada asignada a un host dentro de la red interna corporativa."
      - "La dirección IP pública registrada en Internet con la que el mundo exterior ve al host interno."
      - "La dirección IP del servidor web en Internet visto desde afuera."
      - "La dirección MAC de la interfaz serial del router."
    answer: 0
    explain: "Inside Local es la IP privada real asignada al host interno en la LAN. Inside Global es la IP pública traducida con la que sale a Internet."
  - q: "¿Cómo diferencia Port Address Translation (PAT / NAT Overload) los flujos de tráfico de miles de hosts internos que comparten una única dirección IP pública?"
    options:
      - "Mediante el número de puerto TCP o UDP de origen asignado a cada sesión."
      - "Mediante la dirección MAC de los hosts."
      - "Cambiando la máscara de subred de cada paquete en tránsito."
      - "Asignando un número de VLAN diferente a cada conexión."
    answer: 0
    explain: "PAT utiliza los números de puerto TCP/UDP de origen (de 16 bits, hasta 65,535 puertos teóricos) para mapear múltiples conexiones internas a una sola IP pública."
  - q: "¿Cuál es la palabra clave indispensable al final del comando 'ip nat inside source list' para activar PAT?"
    options:
      - "overload"
      - "pat-enable"
      - "multi-user"
      - "port-share"
    answer: 0
    explain: "La palabra clave 'overload' instruye a Cisco IOS a realizar traducción de puertos (PAT) en lugar de asignar una IP pública exclusiva por host."
  - q: "¿Qué comando borra todas las entradas dinámicas de la tabla de traducciones NAT activas?"
    options:
      - "clear ip nat translation *"
      - "no ip nat translations"
      - "delete nat cache all"
      - "ip nat reset session"
    answer: 0
    explain: "El comando 'clear ip nat translation *' vacía la tabla NAT de todas las entradas dinámicas activas."
---

## Para qué sirve este tema

Debido al agotamiento de las direcciones **IPv4 públicas** en los años 90 (RFC 1918), se desarrolló **NAT (Network Address Translation - RFC 3022)** como solución inmediata para prolongar la vida útil de IPv4. NAT permite que redes privadas completas utilicen rangos de IPs privadas (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) internamente y traduzcan estas direcciones a una o pocas direcciones IPv4 públicas enrutables en Internet al salir por el router de borde.

## Terminología Oficial de Cisco para NAT

Comprender estos 4 términos es crucial para responder correctamente las preguntas del examen CCNA:

| Término | Definición | Ejemplo |
|---|---|---|
| **Inside Local** | Dirección IP privada real asignada al host en la LAN interna. | `192.168.1.50` |
| **Inside Global** | Dirección IP pública con la que el router presenta al host interno ante el mundo exterior. | `203.0.113.15` |
| **Outside Local** | Dirección IP del host externo (servidor en Internet) tal como la ve la red interna. | `198.51.100.80` |
| **Outside Global** | Dirección IP pública real del host externo en Internet. Generalmente idéntica a Outside Local. | `198.51.100.80` |

```text
[ PC Interna ]                      [ Router de Borde ]                     [ Servidor Web ]
192.168.1.50:52134                  NAT Inside  |  NAT Outside              198.51.100.80:80
(Inside Local)                                  |                           (Outside Global)
       |                                        |                                  |
       +===> [Paquete: 192.168.1.50 -> 198.51.100.80]                              |
                                                |                                  |
                        Traduce IP Origen a:    |                                  |
                        203.0.113.15:40120 =====+===> [Paquete: 203.0.113.15 -> 198.51.100.80]
                        (Inside Global)
```

## Tipos de NAT

### 1. NAT Estático (Mapeo Uno a Uno)
Mapea permanentemente una dirección IP privada local a una dirección IP pública global fija. Es bidireccional y se utiliza para publicar servidores internos (web, correo, bases de datos) hacia Internet.

```cisco
Router(config)# ip nat inside source static 192.168.1.10 203.0.113.10
```

### 2. NAT Dinámico (Mapeo Muchos a Muchos)
Mapea hosts internos privados a un conjunto (*pool*) de direcciones públicas. Si el pool tiene 5 direcciones públicas, solo 5 hosts internos pueden navegar simultáneamente; el sexto host debe esperar a que alguno libere su traducción.

```cisco
Router(config)# ip nat pool MI_POOL 203.0.113.20 203.0.113.25 netmask 255.255.255.248
Router(config)# access-list 1 permit 192.168.1.0 0.0.0.255
Router(config)# ip nat inside source list 1 pool MI_POOL
```

### 3. Port Address Translation (PAT / NAT Overload)
Es el tipo de NAT implementado en el 99% de las empresas y hogares. Asocia múltiples direcciones privadas internas a **una sola dirección IP pública** (o a las pocas IPs del pool) diferenciando cada conexión mediante el **número de puerto TCP/UDP de origen** (campo de 16 bits).

#### Configuración de PAT con Sobrecarga de la Interfaz WAN (Típico enlace con IP dinámica):
```cisco
! 1. Definir interfaces Inside y Outside
Router(config)# interface GigabitEthernet0/0/1
Router(config-if)# description LAN Corporativa
Router(config-if)# ip nat inside

Router(config)# interface GigabitEthernet0/0/0
Router(config-if)# description WAN hacia ISP
Router(config-if)# ip nat outside

! 2. Crear ACL que identifique el tráfico privado permitido para traducir
Router(config)# access-list 1 permit 192.168.1.0 0.0.0.255

! 3. Activar PAT ligando la ACL con la interfaz WAN pública usando overload
Router(config)# ip nat inside source list 1 interface GigabitEthernet0/0/0 overload
```

## Comandos de Verificación y Diagnóstico

```cisco
Router# show ip nat translations
Pro Inside global          Inside local           Outside local          Outside global
tcp 203.0.113.1:40120      192.168.1.50:52134     198.51.100.80:80       198.51.100.80:80
icmp 203.0.113.1:1         192.168.1.50:1         8.8.8.8:1              8.8.8.8:1

Router# show ip nat statistics
Total active translations: 2 (0 static, 2 dynamic; 2 extended)
Outside interfaces: GigabitEthernet0/0/0
Inside interfaces: GigabitEthernet0/0/1
Hits: 1420  Misses: 12
CEF Translated packets: 1420, CEF Punts: 0

! Vaciar la tabla de traducciones dinámicas
Router# clear ip nat translation *
```

## Errores comunes

- **Olvidar declarar 'ip nat inside' o 'ip nat outside'**: Si falta este comando en alguna interfaz, el router enruta los paquetes con su IP privada intacta hacia el proveedor, donde son descartados por no ser enrutables en Internet.
- **Olvidar la palabra clave 'overload'**: Si se omite `overload` al usar un pool, el primer host toma la IP pública y los demás quedan sin conexión una vez que las IPs del pool se agotan.
- **Tráfico no contemplado en la ACL**: Si un usuario tiene la IP `192.168.2.10` pero la ACL solo permite `192.168.1.0/24`, sus paquetes no coinciden con la regla NAT y salen sin traducir.

## Checklist antes de avanzar

- [ ] Domina las definiciones de Inside Local, Inside Global, Outside Local y Outside Global.
- [ ] Conoce la diferencia práctica entre NAT estático, NAT dinámico y PAT.
- [ ] Sabe cómo configurar PAT utilizando `interface <if> overload`.
- [ ] Sabe inspeccionar las sesiones activas con `show ip nat translations`.
"""
    },
    {
        "filename": "02-dhcpv4-servidor-y-relay.md",
        "content": """---
title: "DHCPv4: Configuración de servidor y DHCP Relay Agent"
order: 2
duration: 45
objectives:
  - "Comprender el ciclo de vida DORA (Discover, Offer, Request, Acknowledge) de DHCPv4."
  - "Configurar un router Cisco como servidor DHCPv4 con exclusiones, pool, gateway y DNS."
  - "Implementar 'ip helper-address' para reenviar peticiones broadcast de DHCP a través de múltiples subredes."
examTopics: ["4.3"]
lab: "lab-15-dhcp-router"
quiz:
  - q: "¿Cuál es el orden secuencial correcto de los 4 mensajes intercambiados en DHCPv4?"
    options:
      - "DHCPDISCOVER -> DHCPOFFER -> DHCPREQUEST -> DHCPACK"
      - "DHCPREQUEST -> DHCPDISCOVER -> DHCPACK -> DHCPOFFER"
      - "DHCPHELLO -> DHCPOFFER -> DHCPCONNECT -> DHCPACK"
      - "DHCPDISCOVER -> DHCPACK -> DHCPREQUEST -> DHCPOFFER"
    answer: 0
    explain: "La mnemotecnia es DORA: Discover (del cliente), Offer (del servidor), Request (del cliente aceptando) y Acknowledge (del servidor confirmando)."
  - q: "¿Qué comando se debe utilizar para evitar que el servidor DHCP de Cisco IOS asigne las IPs de los switches y routers de la red?"
    options:
      - "ip dhcp excluded-address 192.168.1.1 192.168.1.10"
      - "no ip dhcp pool range 192.168.1.1 192.168.1.10"
      - "ip dhcp reserve 192.168.1.1 192.168.1.10"
      - "deny dhcp 192.168.1.1 192.168.1.10"
    answer: 0
    explain: "El comando de configuración global 'ip dhcp excluded-address <inicio> <fin>' reserva un rango de IPs para que no sean entregadas a clientes."
  - q: "¿En qué interfaz y con qué comando se configura el DHCP Relay Agent cuando los clientes están en una subred diferente a la del servidor DHCP centralizado?"
    options:
      - "En la interfaz LAN local del router que recibe los broadcasts, con 'ip helper-address <IP-Servidor>'."
      - "En la interfaz WAN del servidor con 'ip dhcp forward-to <IP>'."
      - "En el switch de acceso con 'ip dhcp snoop enable'."
      - "En el cliente con 'ipconfig /relay'."
    answer: 0
    explain: "El comando 'ip helper-address' se configura en la interfaz de entrada (gateway local) de la subred donde residen los clientes para convertir sus broadcasts en paquetes unicast dirigidos al servidor central."
  - q: "¿Cuáles son los puertos UDP utilizados por el protocolo DHCPv4?"
    options:
      - "UDP 67 (Servidor) y UDP 68 (Cliente)"
      - "UDP 53 (Servidor) y UDP 54 (Cliente)"
      - "TCP 80 y TCP 443"
      - "UDP 546 y UDP 547"
    answer: 0
    explain: "DHCPv4 utiliza el puerto UDP 67 para el servidor y UDP 68 para el cliente. (En IPv6 se utilizan UDP 546 y 547)."
---

## Para qué sirve este tema

El protocolo **DHCP (Dynamic Host Configuration Protocol - RFC 2131)** automatiza la asignación de parámetros de red IPv4: dirección IP, máscara de subred, puerta de enlace predeterminada (Default Gateway), servidores DNS y nombres de dominio. Sin DHCP, un administrador debería desplazarse físicamente a cada estación de trabajo para configurar la red a mano. Además, en redes corporativas con servidores centralizados en un Data Center, es imprescindible dominar el reenvío de broadcasts mediante **DHCP Relay (`ip helper-address`)**.

## El Proceso DORA

Cuando una computadora arranca en la red sin IP estática:

```text
[ Cliente DHCP ]                                      [ Servidor DHCP ]
Port: UDP 68                                          Port: UDP 67
      |                                                     |
      +========== 1. DHCPDISCOVER (Broadcast L2/L3) ======>|
      |   Src: 0.0.0.0:68  Dst: 255.255.255.255:67         |
      |                                                     |
      |<========= 2. DHCPOFFER (Unicast o Broadcast) =======+
      |   Ofrece IP: 192.168.1.100, Mask, Leasetime         |
      |                                                     |
      +========== 3. DHCPREQUEST (Broadcast) ==============>|
      |   "Acepto formalmente la oferta de IP ..."          |
      |                                                     |
      |<========= 4. DHCPACK (Unicast o Broadcast) =========+
      |   Confirmación oficial: Asigna Gateway, DNS, etc.   |
```

- **Puertos UDP**: El cliente envía peticiones desde el puerto **UDP 68** hacia el servidor en el puerto **UDP 67**.

## Configuración de Cisco IOS como Servidor DHCPv4

```cisco
! Paso 1: Excluir direcciones estáticas (Gateways, impresoras, switches)
! ¡Debe configurarse ANTES de crear el pool!
Router(config)# ip dhcp excluded-address 192.168.10.1 192.168.10.20
Router(config)# ip dhcp excluded-address 192.168.10.254

! Paso 2: Crear el pool de direcciones y definir los parámetros
Router(config)# ip dhcp pool LAN_VENTAS
Router(config-dhcp)# network 192.168.10.0 255.255.255.0
Router(config-dhcp)# default-router 192.168.10.1
Router(config-dhcp)# dns-server 8.8.8.8 1.1.1.1
Router(config-dhcp)# domain-name empresa.local
Router(config-dhcp)# lease 7 0 0    ! 7 días, 0 horas, 0 minutos
```

## DHCP Relay Agent (`ip helper-address`)

Los routers **no reenvían paquetes de broadcast** de capa 3 (`255.255.255.255`). Si el servidor DHCP corporativo está ubicado en una VLAN de servicios o Data Center remoto (ej. `10.50.1.10`), las peticiones `DHCPDISCOVER` de los clientes en `192.168.10.0/24` morirán en el router local.

Para solucionar esto, el router actúa como un **Agente de Retransmisión (Relay Agent)**: intercepta el broadcast local en la interfaz LAN, lo encapsula en un paquete **Unicast** con su propia IP como dirección de origen y lo envía al servidor remoto.

```text
[ PCs LAN 10 ] ---> Broadcast ---> [ Router R1 (Relay) ] === Unicast ===> [ Servidor DHCP ]
                                   int Gi0/0/1 (192.168.10.1)              IP: 10.50.1.10
                                   ip helper-address 10.50.1.10
```

### Configuración del Helper Address en R1:
```cisco
Router(config)# interface GigabitEthernet0/0/1
Router(config-if)# ip helper-address 10.50.1.10
```

> **Dato de examen CCNA**: Por defecto, `ip helper-address` no solo reenvía DHCP (UDP 67/68), sino también otros 7 servicios broadcast: TFTP (UDP 69), DNS (UDP 53), Time (UDP 37), TACACS (UDP 49), NetBIOS Name Server (UDP 137) y NetBIOS Datagram (UDP 138).

## Verificación de DHCP

```cisco
Router# show ip dhcp binding
IP address       Client-ID/Hardware address     Lease expiration        Type
192.168.10.21    0100.5079.6668.01              Mar 15 2026 12:00 PM    Automatic
192.168.10.22    0100.1122.3344.55              Mar 15 2026 12:04 PM    Automatic

Router# show ip dhcp pool LAN_VENTAS
Pool LAN_VENTAS :
 Utilization mark (high/low)    : 100 / 0
 Subnet size (total/free)       : 254 / 232
 Lease count                    : 2

Router# show ip dhcp server statistics
```

## Errores comunes

- **Olvidar configurar 'ip dhcp excluded-address'**: Si no se excluyen las direcciones IP asignadas a interfaces de routers o switches, el servidor DHCP las asignará a clientes, generando conflictos de IP duplicada en la red.
- **Configurar 'ip helper-address' en la interfaz incorrecta**: El helper address debe colocarse en la **interfaz que recibe el broadcast del cliente** (la interfaz LAN de cara a los usuarios), no en la interfaz WAN que mira hacia el servidor.

## Checklist antes de avanzar

- [ ] Conozco las fases DORA y qué dispositivo genera cada mensaje.
- [ ] Sé qué puertos UDP intervienen en DHCP (67 servidor, 68 cliente).
- [ ] Puedo configurar un pool DHCP completo con exclusiones en Cisco IOS.
- [ ] Comprendo cómo `ip helper-address` transforma un broadcast en unicast.
"""
    },
    {
        "filename": "03-dhcpv6-slaac-stateful-stateless.md",
        "content": """---
title: "DHCPv6 y SLAAC: Métodos de autoconfiguración en IPv6"
order: 3
duration: 45
objectives:
  - "Diferenciar los 3 métodos de autoconfiguración IPv6: SLAAC puro, Stateless DHCPv6 y Stateful DHCPv6."
  - "Comprender el rol de los mensajes Router Advertisement (RA), Router Solicitation (RS) y los flags M y O."
  - "Configurar un router Cisco para emitir flags y actuar como servidor DHCPv6 Stateful y Stateless."
examTopics: ["4.3", "4.3.a"]
lab: "lab-17-dhcpv6-stateful"
quiz:
  - q: "En SLAAC (Stateless Address Autoconfiguration), ¿cómo obtiene el cliente su dirección IPv6 de 128 bits?"
    options:
      - "Recibe el prefijo /64 del router mediante un mensaje RA y genera su propio Interface ID de 64 bits (vía EUI-64 o aleatorio)."
      - "El router le asigna una IP completa y la guarda en una base de datos local."
      - "Un servidor DHCPv4 le entrega la IP traducida mediante NAT64."
      - "El cliente lee la dirección de su archivo local hosts."
    answer: 0
    explain: "Con SLAAC, el router envía el prefijo de red en el mensaje RA (ICMPv6 Tipo 134); el cliente combina ese prefijo de 64 bits con un Interface ID de 64 bits generado localmente."
  - q: "¿Qué valor deben tener los flags M (Managed) y O (Other) en el mensaje RA para activar Stateless DHCPv6?"
    options:
      - "Flag M = 0, Flag O = 1"
      - "Flag M = 1, Flag O = 0"
      - "Flag M = 0, Flag O = 0"
      - "Flag M = 1, Flag O = 1"
    answer: 0
    explain: "Stateless DHCPv6 utiliza M=0 (el cliente usa SLAAC para crear su IP) y O=1 (el cliente consulta al servidor DHCPv6 para obtener otra información, como servidores DNS)."
  - q: "¿Cuál es el flag que, al activarse (M=1), obliga a los clientes a obtener su dirección IPv6 completa y parámetros desde un servidor DHCPv6 Stateful?"
    options:
      - "Managed Address Configuration flag (Flag M)"
      - "Other Configuration flag (Flag O)"
      - "Autonomous Address Allocation flag (Flag A)"
      - "Router Lifetime flag"
    answer: 0
    explain: "El flag M (Managed) indica al host que debe ignorar la generación SLAAC y acudir a un servidor DHCPv6 para que le entregue una dirección IPv6 (Stateful)."
  - q: "¿Cuáles son los puertos UDP utilizados por el protocolo DHCPv6?"
    options:
      - "UDP 546 (Cliente) y UDP 547 (Servidor)"
      - "UDP 67 (Servidor) y UDP 68 (Cliente)"
      - "UDP 53 (Servidor) y UDP 54 (Cliente)"
      - "UDP 161 y UDP 162"
    answer: 0
    explain: "DHCPv6 utiliza los puertos UDP 546 para clientes y UDP 547 para servidores y agentes de retransmisión."
---

## Para qué sirve este tema

En **IPv6**, no existe una única manera de obtener direccionamiento dinámico. El diseño de IPv6 introdujo **SLAAC (Stateless Address Autoconfiguration)**, una tecnología revolucionaria que permite a cualquier dispositivo conectarse a la red y autoconfigurar su dirección IP pública global **sin necesidad de un servidor DHCP**.

Sin embargo, para redes corporativas donde se requiere control estricto de auditoría o entrega de servidores DNS personalizados, IPv6 proporciona una combinación flexible entre **SLAAC**, **Stateless DHCPv6** y **Stateful DHCPv6**, controlada a través de las banderas (*flags*) de los mensajes **ICMPv6 Router Advertisement (RA)**.

## Los 3 Métodos de Asignación Dinámica en IPv6

```text
[ ¿Cómo obtiene el host su IP y DNS? ]
        │
        ├── 1. SLAAC Puro: IP autogenerada (SLAAC) + Gateway (del Router RA). No hay servidor DHCP.
        │
        ├── 2. Stateless DHCPv6: IP autogenerada (SLAAC) + DNS/Dominio entregado por servidor DHCPv6.
        │
        └── 3. Stateful DHCPv6: IP entregada por DHCPv6 + DNS/Dominio entregado por servidor DHCPv6 (Igual que en IPv4).
```

### Tabla Comparativa de Flags RA (M y O)

| Método | Flag M (Managed) | Flag O (Other) | ¿Quién da la IP? | ¿Quién da el DNS? |
|---|---|---|---|---|
| **SLAAC Puro** | 0 | 0 | El propio host vía prefijo RA | Router RA (opción RDNSS) o ninguno |
| **Stateless DHCPv6** | 0 | **1** | El propio host vía prefijo RA | **Servidor DHCPv6** |
| **Stateful DHCPv6** | **1** | 0 (o 1) | **Servidor DHCPv6** | **Servidor DHCPv6** |

## Mensajes ICMPv6 de Descubrimiento de Router

- **RS (Router Solicitation - Tipo 133)**: Emitido por el host hacia la dirección multicast `FF02::2` (All-Routers) al encenderse para pedir información de red de inmediato.
- **RA (Router Advertisement - Tipo 134)**: Emitido periódicamente por el router hacia `FF02::1` (All-Nodes) cada 200 segundos o en respuesta a un RS. Contiene el prefijo `/64`, MTU, tiempo de vida y las banderas **M** y **O**.

## Configuración de Stateful DHCPv6 en Cisco IOS

En modo Stateful, el router actúa como servidor DHCPv6 asignando direcciones IP completas y registrando la asignación en una base de datos de concesiones (*leases*):

```cisco
Router(config)# ipv6 unicast-routing

! Paso 1: Crear el pool DHCPv6
Router(config)# ipv6 dhcp pool POOL_IPV6_CORP
Router(config-dhcpv6)# address prefix 2001:db8:acad:10::/64
Router(config-dhcpv6)# dns-server 2001:4860:4860::8888
Router(config-dhcpv6)# domain-name empresa.com

! Paso 2: Asociar el pool y cambiar las banderas en la interfaz LAN
Router(config)# interface GigabitEthernet0/0/1
Router(config-if)# ipv6 address 2001:db8:acad:10::1/64
Router(config-if)# ipv6 dhcp server POOL_IPV6_CORP
! Activar Flag M (Managed) para forzar DHCPv6 Stateful
Router(config-if)# ipv6 nd managed-config-flag
```

## Configuración de Stateless DHCPv6 en Cisco IOS

En modo Stateless, el cliente usa SLAAC para crear su propia dirección IP con el prefijo anunciado por el router, pero contacta al servidor DHCPv6 solo para obtener DNS y dominio:

```cisco
Router(config)# ipv6 dhcp pool POOL_SOLO_DNS
Router(config-dhcpv6)# dns-server 2001:4860:4860::8888
Router(config-dhcpv6)# domain-name empresa.com

Router(config)# interface GigabitEthernet0/0/1
Router(config-if)# ipv6 dhcp server POOL_SOLO_DNS
! Activar Flag O (Other) manteniendo M=0
Router(config-if)# ipv6 nd other-config-flag
```

## Verificación de DHCPv6

```cisco
Router# show ipv6 dhcp pool
Router# show ipv6 dhcp binding
Client: FE80::A00:27FF:FE12:3456
  DUID: 0001000129B4...
  Username : connected
  IA NA: IA ID 0x00040001, T1 43200, T2 69120
    Address: 2001:DB8:ACAD:10:15::2
            preferred lifetime 86400, valid lifetime 172800

Router# show ipv6 interface GigabitEthernet0/0/1
```

## Errores comunes

- **Olvidar que 'ipv6 unicast-routing' es requisito para que el router envíe RAs**: Si este comando no está activo, el router no transmite mensajes RA y los clientes nunca podrán usar SLAAC ni descubrir los flags de la red.
- **Confundir el rol de los flags M y O**: Recordar que `M` viene de *Managed* (Stateful completo) y `O` viene de *Other Information* (Stateless, solo DNS).

## Checklist antes de avanzar

- [ ] Comprendo la diferencia entre SLAAC, Stateless DHCPv6 y Stateful DHCPv6.
- [ ] Conozco las funciones de los mensajes RS (Tipo 133) y RA (Tipo 134).
- [ ] Sé qué significan los flags M (Managed) y O (Other).
- [ ] Conozco los puertos UDP de DHCPv6 (546 cliente y 547 servidor).
"""
    },
    {
        "filename": "04-servicios-ntp-snmp-syslog.md",
        "content": """---
title: "Gestión de red: NTP, SNMP y Syslog"
order: 4
duration: 45
objectives:
  - "Sincronizar el reloj del hardware de los dispositivos Cisco mediante NTP (Network Time Protocol) y niveles Stratum."
  - "Configurar Syslog para registro de eventos con los 8 niveles de severidad en un servidor centralizado."
  - "Comprender la arquitectura de SNMP (Manager, Agent, MIB, OID, Traps/Informs) y las mejoras de seguridad en SNMPv3."
examTopics: ["4.4", "4.5", "4.6"]
lab: "lab-19-gestion-ntp-snmp-syslog"
quiz:
  - q: "¿Cuál es el nivel de severidad Syslog correspondiente a 'Warning' (Advertencia) en Cisco IOS?"
    options:
      - "Nivel 4"
      - "Nivel 1"
      - "Nivel 6"
      - "Nivel 0"
    answer: 0
    explain: "Los niveles van de 0 a 7. Nivel 4 es Warning. (0=Emergency, 1=Alert, 2=Critical, 3=Error, 4=Warning, 5=Notice, 6=Informational, 7=Debug)."
  - q: "¿Qué versión de SNMP introduce autenticación criptográfica mediante hash (MD5/SHA) y cifrado de paquetes (DES/AES)?"
    options:
      - "SNMPv3"
      - "SNMPv1"
      - "SNMPv2c"
      - "SNMPv4"
    answer: 0
    explain: "SNMPv3 introdujo los niveles de seguridad authNoPriv y authPriv con autenticación SHA y cifrado AES, superando las contraseñas en texto claro (Community Strings) de SNMPv1 y SNMPv2c."
  - q: "¿Qué representa el valor 'Stratum' en el protocolo NTP?"
    options:
      - "La distancia jerárquica en saltos respecto al reloj atómico de referencia primaria (Stratum 0)."
      - "El número de routers conectados a la red."
      - "La velocidad del procesador del router en GHz."
      - "El número de zona horaria UTC del dispositivo."
    answer: 0
    explain: "Stratum indica la distancia jerárquica a la fuente primaria de tiempo: Stratum 0 son relojes atómicos/GPS, Stratum 1 son servidores conectados directamente a Stratum 0, Stratum 2 se sincronizan con Stratum 1, etc."
  - q: "¿Cuál es la diferencia fundamental entre un SNMP Trap y un SNMP Inform?"
    options:
      - "Un Inform requiere acuse de recibo (ACK) por parte del SNMP Manager; un Trap no se confirma (Best-Effort)."
      - "Los Traps usan TCP y los Informs usan UDP."
      - "Los Traps solo envían errores de hardware y los Informs estadísticas de interfaces."
      - "Los Informs son incompatibles con SNMPv3."
    answer: 0
    explain: "Un SNMP Trap se envía sin confirmación (UDP 162 sin ACK). Un SNMP Inform requiere que el Manager responda con un mensaje de confirmación; si no llega, el agente retransmite el evento."
---

## Para qué sirve este tema

La administración profesional de redes empresariales no se realiza iniciando sesión equipo por equipo. Se emplean herramientas de monitorización y observabilidad centralizadas. Para correlacionar incidentes de seguridad y fallas operativas, es obligatorio que todos los switches, routers y firewalls compartan la misma hora exacta mediante **NTP**, envíen sus registros de auditoría a un servidor **Syslog** central y reporten estadísticas de uso mediante **SNMP**.

## 1. NTP (Network Time Protocol - UDP 123)

NTP sincroniza la fecha y hora de todos los dispositivos de la red. Una marca de tiempo (*timestamp*) errónea hace inútil cualquier análisis forense de seguridad.

### Jerarquía de Estratos (Stratum Levels):
- **Stratum 0**: Fuentes de tiempo de altísima precisión no conectadas directamente a la red (Relojes atómicos de cesio, satélites GPS).
- **Stratum 1**: Servidores conectados directamente a fuentes Stratum 0.
- **Stratum 2**: Servidores que sincronizan su hora con servidores Stratum 1 a través de la red IP.
- **Stratum 16**: Dispositivo no sincronizado / reloj no confiable.

```cisco
! Configuración de cliente NTP en Cisco IOS
Router(config)# ntp server 203.0.113.50
Router(config)# clock timezone CST -6 0
Router(config)# service timestamps log datetime msec show-timezone
```

Verificación:
```cisco
Router# show ntp status
Clock is synchronized, stratum 3, reference is 203.0.113.50
Router# show ntp associations
```

## 2. Syslog (Registro del Sistema - UDP 514)

Syslog recopila y almacena mensajes de estado del sistema. Cada mensaje de log de Cisco tiene el formato:
`*Mar 1 00:15:32.120: %LINK-3-UPDOWN: Interface GigabitEthernet0/0/1, changed state to up`

### Los 8 Niveles de Severidad de Syslog (0 al 7):

| Nivel | Nombre | Descripción | Regla Mnemotécnica |
|---|---|---|---|
| **0** | **Emergency** | El sistema es totalmente inutilizable. | **E**very (Emergencia) |
| **1** | **Alert** | Se requiere acción inmediata del operador. | **A**lley (Alerta) |
| **2** | **Critical** | Condición crítica en el hardware o software. | **C**at (Crítico) |
| **3** | **Error** | Condición de error en un proceso o interfaz. | **E**ats (Error) |
| **4** | **Warning** | Condición de advertencia operativa. | **W**et (Warning) |
| **5** | **Notice** | Evento normal pero significativo (ej. interfaz UP). | **N**oodles (Noticia) |
| **6** | **Informational** | Mensaje informativo general de rutina. | **I**n (Información) |
| **7** | **Debugging** | Salida detallada producida por comandos `debug`. | **D**itches (Debug) |

### Configuración de Syslog Remoto:
```cisco
Router(config)# logging host 10.1.1.50
Router(config)# logging trap warnings        ! Envía al servidor niveles 0 a 4
Router(config)# logging source-interface GigabitEthernet0/0/0
```

## 3. SNMP (Simple Network Management Protocol)

SNMP permite a un sistema de gestión (**NMS / SNMP Manager**) supervisar y controlar dispositivos de red (**SNMP Agents**).

- **MIB (Management Information Base)**: Base de datos estructurada jerárquicamente en forma de árbol que almacena variables del equipo (ej. tráfico por interfaz, uso de CPU).
- **OID (Object Identifier)**: Cadena numérica que apunta a una variable concreta (ej. `1.3.6.1.2.1.1.5.0` es el nombre del host).
- **Operaciones**:
  - `GET / GET-NEXT`: El Manager solicita el valor de una variable al Agente (UDP 161).
  - `SET`: El Manager cambia una configuración en el Agente (UDP 161).
  - `TRAP`: El Agente avisa de un evento imprevisto al Manager sin confirmación (UDP 162).
  - `INFORM`: El Agente avisa de un evento y exige acuse de recibo al Manager (UDP 162).

### Versiones de SNMP:
- **SNMPv1 y SNMPv2c**: Inseguras. Usan contraseñas en texto claro (*Community Strings*: `ro` lectura, `rw` escritura).
- **SNMPv3**: Seguridad criptográfica robusta con 3 niveles:
  1. `noAuthNoPriv`: Sin autenticación, sin cifrado.
  2. `authNoPriv`: Autenticación con MD5 o SHA; sin cifrado.
  3. `authPriv`: Autenticación (SHA) y cifrado completo del paquete mediante **AES**.

### Configuración de SNMPv3 en Cisco IOS:
```cisco
! 1. Definir vista MIB permitida
Router(config)# snmp-server view VISTA_TODO iso included

! 2. Crear grupo con nivel authPriv
Router(config)# snmp-server group GRUPO_SEGURO v3 priv read VISTA_TODO

! 3. Crear usuario con hash SHA y cifrado AES
Router(config)# snmp-server user admin_snmp GRUPO_SEGURO v3 auth sha PasswordAuth123 priv aes 128 PasswordPriv456

! 4. Configurar servidor de destino para Informs/Traps
Router(config)# snmp-server host 10.1.1.50 informs version 3 priv admin_snmp
```

## Errores comunes

- **Usar SNMPv1 o SNMPv2c con comunidades por defecto (public/private)**: Permite que cualquier persona con un escáner de red lea toda la configuración de los equipos o cambie parámetros con la comunidad de escritura.
- **Olvidar 'service timestamps log datetime'**: Si no se activa, los logs del router mostrarán solo los segundos transcurridos desde el último encendido (*uptime*) en lugar de la fecha y hora real.

## Checklist antes de avanzar

- [ ] Conozco los niveles de Stratum de NTP (0 al 16).
- [ ] Memorizo los 8 niveles de severidad de Syslog (0 Emergency al 7 Debug).
- [ ] Entiendo los componentes de SNMP: Manager, Agent, MIB, OID, Traps e Informs.
- [ ] Sé por qué SNMPv3 es el único recomendado y cómo opera `authPriv`.
"""
    },
    {
        "filename": "05-calidad-de-servicio-qos.md",
        "content": """---
title: "Calidad de Servicio (QoS): Fundamentos y Mecanismos"
order: 5
duration: 40
objectives:
  - "Comprender la necesidad de QoS en redes convergentes ante problemas de Delay, Jitter y Packet Loss."
  - "Diferenciar los modelos de QoS: Best Effort, IntServ (Integrated Services) y DiffServ (Differentiated Services)."
  - "Analizar el marcado de paquetes con campos CoS (802.1Q) y DSCP (IPv4/IPv6), y las técnicas de cola y conformado de tráfico."
examTopics: ["4.7"]
quiz:
  - q: "¿Qué fenómeno de red se define como la variación en el tiempo de retardo entre paquetes consecutivos que llegan al receptor?"
    options:
      - "Jitter"
      - "Latencia"
      - "Atenuación"
      - "Ancho de banda"
    answer: 0
    explain: "El Jitter es la variación temporal en el retardo de llegada de los paquetes. Es especialmente destructivo para el tráfico de voz y video en tiempo real."
  - q: "¿Cuántos bits utiliza el campo DSCP (Differentiated Services Code Point) en el encabezado IP para clasificar el tráfico?"
    options:
      - "6 bits (permitiendo 64 valores de clasificación diferentes)"
      - "3 bits (8 valores)"
      - "8 bits (256 valores)"
      - "16 bits"
    answer: 0
    explain: "DSCP utiliza los 6 bits más significativos del byte ToS/Traffic Class, lo que permite hasta 64 clases de servicio diferenciadas (los 2 bits restantes son para ECN)."
  - q: "¿Cuál es el valor DSCP comúnmente reservado para el tráfico de voz en tiempo real (VoIP) que requiere la máxima prioridad (Expedited Forwarding)?"
    options:
      - "EF (DSCP 46)"
      - "AF11 (DSCP 10)"
      - "CS0 (DSCP 0 / Best Effort)"
      - "AF41 (DSCP 34)"
    answer: 0
    explain: "Expedited Forwarding (EF) tiene el valor decimal DSCP 46 y está diseñado específicamente para tráfico de voz que no tolera retardo ni pérdida de paquetes."
  - q: "¿Cuál es la diferencia principal entre Traffic Policing (Vigilancia) y Traffic Shaping (Conformado)?"
    options:
      - "Policing descarta el tráfico excedente de inmediato, mientras que Shaping lo almacena en un búfer para suavizar la tasa de salida."
      - "Policing cifra los paquetes y Shaping los descomprime."
      - "Shaping solo funciona en switches de capa 2 y Policing en routers."
      - "Policing aumenta el ancho de banda del enlace automáticamente."
    answer: 0
    explain: "Policing aplica un límite estricto y descarta o remarca los paquetes que sobrepasan la tasa contratada. Shaping almacena el exceso en memoria (búfer) y lo envía a un ritmo constante para evitar descartes."
---

## Para qué sirve este tema

En las redes modernas convergentes, los mismos enlaces de fibra y cobre transportan simultáneamente **datos transaccionales** (web, correos, transferencias de archivos), **llamadas de voz sobre IP (VoIP)** y **videoconferencias en tiempo real**. El tráfico de datos tolera retardos y pérdidas gracias a las retransmisiones de TCP; sin embargo, una conversación de voz o video transmitida por UDP se vuelve ininteligible si hay retrasos o pérdida de paquetes. 

**QoS (Quality of Service)** proporciona mecanismos para priorizar el tráfico crítico sobre el tráfico no esencial cuando el enlace se congestiona.

## Problemas Clásicos que Resuelve QoS

1. **Falta de Ancho de Banda**: Demasiado tráfico intentando cruzar una interfaz lenta.
2. **Delay (Retardo / Latencia)**: El tiempo que tarda un paquete en viajar de origen a destino. Para voz humana interactiva no debe superar los **150 ms** de extremo a extremo.
3. **Jitter (Variación de retardo)**: Si un paquete de audio llega en 20 ms y el siguiente en 80 ms, la voz se entrecorta y distorsiona. No debe superar los **30 ms**.
4. **Packet Loss (Pérdida de paquetes)**: Descarte de tramas cuando los búferes de interfaz se llenan. En VoIP la pérdida de paquetes debe mantenerse inferior al **1%**.

## Modelos Arquitectónicos de QoS

| Modelo | Descripción | Ventajas / Desventajas |
|---|---|---|
| **Best Effort (Mejor Esfuerzo)** | El comportamiento por defecto de Internet. Todos los paquetes se tratan con la misma prioridad; no hay garantías. | Simple, sin configuración, pero pésimo para voz/video bajo congestión. |
| **IntServ (Integrated Services)** | Reserva recursos y ancho de banda garantizados de extremo a extremo en cada router antes de transmitir mediante el protocolo **RSVP**. | Altamente garantizado, pero no escala en grandes redes (los routers colapsan manteniendo estados de flujo). |
| **DiffServ (Differentiated Services)** | El estándar corporativo moderno. Cada paquete es clasificado y marcado en su cabecera al entrar a la red (CoS o DSCP). Los routers intermedios aplican políticas según la marca (*Per-Hop Behavior - PHB*). | Altamente escalable y flexible; no requiere señalización previa ni reserva de estado. |

## Mecanismos de Marcado: CoS vs DSCP

```text
Capa 2: Trama Ethernet 802.1Q (Campo PRI / CoS) -> 3 bits (0 a 7)
[ Preamble ] [ MAC Dest ] [ MAC Src ] [ 802.1Q Tag: CoS (3 bits) ] [ Type ] [ Payload ]

Capa 3: Cabecera IPv4 (Byte ToS) / IPv6 (Traffic Class)
[ Version ] [ IHL ] [ DSCP (6 bits) | ECN (2 bits) ] [ Total Length ] ...
```

### 1. Class of Service (CoS - Capa 2)
Usa los 3 bits del campo *Priority Code Point (PCP)* en la etiqueta 802.1Q. Permite 8 niveles (0 a 7). Solo existe mientras la trama viaja por enlaces troncales con etiquetado 802.1Q; al salir a un enlace de acceso o interfaz enrutada, el tag desaparece.

### 2. Differentiated Services Code Point (DSCP - Capa 3)
Usa los 6 bits superiores del byte Type of Service (IPv4) o Traffic Class (IPv6). Permite $2^6 = 64$ valores de prioridad que permanecen intactos a lo largo de toda la ruta IP.

#### Clases Estándar DSCP:
- **Default / Best Effort (CS0 / DSCP 0)**: Tráfico normal no prioritario.
- **Expedited Forwarding (EF - DSCP 46)**: Diseñado exclusivamente para tráfico de **Voz en tiempo real**. Recibe atención estricta e inmediata en la cola de salida (*Priority Queuing*).
- **Assured Forwarding (AF)**: 4 clases (AF1 a AF4) con 3 niveles de descarte cada una (ej. AF41 para video interactivo).
- **Class Selector (CS1 a CS7)**: Mantiene retrocompatibilidad con los 3 bits IP Precedence tradicionales.

## Técnicas de Gestión de Tráfico: Policing vs Shaping

```text
Tráfico de Entrada Excedente:
     ^^^^^^^  <--- Tráfico que supera la tasa contratada (ej. 100 Mbps)
_________________ Tasa Límite (100 Mbps)

[ Traffic Policing ]                    [ Traffic Shaping ]
Descarta o remarca el exceso de         Almacena el exceso en un búfer
inmediato. Genera caídas abruptas       y lo transmite de manera uniforme.
(comportamiento tipo "serrucho").       Introduce un leve retardo, pero evita pérdidas.
```

- **Queuing (Colas)**: Algoritmos para ordenar los paquetes en los búferes de salida (ej. **CBWFQ** - Class-Based Weighted Fair Queuing y **LLQ** - Low Latency Queuing para dar prioridad absoluta a VoIP).
- **Congestion Avoidance**: Mecanismos como **WRED (Weighted Random Early Detection)** que descartan paquetes TCP de forma preventiva y aleatoria antes de que el búfer se llene al 100%, evitando la sincronización global de caídas de ventana TCP.

## Errores comunes

- **Confundir Policing con Shaping**: Policing descarta el tráfico excedente de inmediato; Shaping lo retiene en un búfer temporal y lo dosifica de forma suave.
- **Asignar colas prioritarias a transferencias de archivos grandes**: Si se asigna prioridad absoluta (LLQ) a descargas HTTP o backups, el tráfico de datos acapara el enlace y mata el tráfico interactivo. La cola de baja latencia debe reservarse estrictamente para voz y video con control de admisión estricto.

## Checklist antes de avanzar

- [ ] Identifico las métricas clave de degradación: Latencia, Jitter y Packet Loss.
- [ ] Conozco las tolerancias de VoIP (Latencia < 150 ms, Jitter < 30 ms, Pérdida < 1%).
- [ ] Comprendo la diferencia entre los 3 bits de CoS (Capa 2) y los 6 bits de DSCP (Capa 3).
- [ ] Reconozco el valor DSCP EF (Expedited Forwarding / DSCP 46) para voz.
- [ ] Entiendo la diferencia de comportamiento entre Traffic Policing y Traffic Shaping.
"""
    }
]
