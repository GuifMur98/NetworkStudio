---
title: "CCNA 01 · Biblia de Comandos Cisco IOS (Configuración y Verificación)"
order: 5
category: "Cisco CCNA"
description: "Referencia rápida integral de comandos Cisco IOS 15.x/17.x organizados por módulo: Configuración Base, VLANs/STP/LACP, OSPF/EIGRP/BGP, NAT/DHCP, ACLs/Port-Security y Diagnóstico."
readTimeMinutes: 50
---

# Manual de Referencia: Biblia de Comandos Cisco IOS (CCNA 200-301 v1.1)

## 1. Propósito Operativo y Alcance en Ingeniería Cisco

En entornos empresariales reales basados en switches Catalyst (IOS-XE 17.x) y routers ISR/ASR (IOS 15.x / IOS-XE), la línea de comandos (**CLI**) sigue siendo el estándar universal tanto para la puesta en marcha inicial (*Day-0/Day-1 provisioning*) como para el diagnóstico quirúrgico de incidentes bajo presión. Aunque existan plataformas de gestión centralizada como Catalyst Center o automatización vía Ansible, cuando un enlace troncal cae o una adyacencia OSPF queda atascada, el ingeniero depende del dominio exacto de la sintaxis Cisco IOS, de sus modos jerárquicos y del ciclo de vida de sus archivos de configuración.

Este manual consolida la arquitectura interna del sistema operativo Cisco IOS junto con plantillas de configuración completas, comentadas y listas para producción en los seis dominios del examen **CCNA 200-301 v1.1**, acompañadas de salidas reales de verificación.

---

## 2. Arquitectura de Memoria, Secuencia de Arranque y Jerarquía de Modos CLI

Para evitar pérdidas catastróficas de configuración tras un corte eléctrico o bloqueos accidentales durante ventanas de cambio, es imprescindible comprender dónde vive cada elemento dentro del equipo Cisco y cómo interactúan los niveles de privilegio.

![Jerarquía de modos CLI, memoria NVRAM/Flash/RAM y secuencia de arranque Cisco IOS](/illustrations/manuals/ccna-01-guia-comandos-cisco-ios.svg)

### Componentes de Memoria y Secuencia de Arranque

| Componente de Memoria | Volatilidad | Contenido Almacenado | Comando de Inspección / Gestión |
| :--- | :--- | :--- | :--- |
| **ROM** | No volátil (solo lectura) | Código **POST**, **Bootstrap** y modo de recuperación **ROMMON** | `show version` (muestra versión ROMMON y Configuration Register) |
| **Flash** | No volátil | Imagen binaria de Cisco IOS / IOS-XE (`.bin`), archivos VLAN (`vlan.dat`) | `dir flash:` / `show flash:` |
| **NVRAM** | No volátil | Archivo **`startup-config`** (configuración persistente tras reinicio) | `show startup-config` / `copy running-config startup-config` |
| **RAM** | Volátil (se borra al apagar) | **`running-config`**, tablas RIB/FIB, tabla MAC, caché ARP y buffers de paquetes | `show running-config` / `show memory statistics` |

El arranque sigue estrictamente cuatro fases:
1. **POST (Power-On Self-Test):** La ROM verifica integridad de CPU, RAM e interfaces físicas.
2. **Bootstrap y lectura del Configuration Register:** Normalmente `0x2102`. Si se modifica a `0x2142` en ROMMON, el equipo ignora la `startup-config` para permitir recuperación de contraseñas.
3. **Carga de imagen IOS desde Flash a RAM:** El bootloader localiza el archivo `.bin` especificado en `boot system` o el primero disponible en Flash.
4. **Carga de configuración (`startup-config` → `running-config`):** Si existe en NVRAM, se aplica línea por línea; de lo contrario, el equipo inicia el asistente interactivo *Initial Configuration Dialog*.

### Jerarquía de Modos de la CLI
- **User EXEC (`Router>`):** Privilegio nivel `1`. Solo permite comandos básicos no destructivos (`ping`, `traceroute`, `show version`).
- **Privileged EXEC (`Router#`):** Privilegio nivel `15` tras ejecutar `enable`. Permite inspeccionar toda la configuración (`show running-config`), realizar `debug` y copiar archivos.
- **Global Configuration (`Router(config)#`):** Acceso mediante `configure terminal`. Modifica parámetros globales del sistema (hostname, usuarios, rutas estáticas).
- **Submodos Específicos:** `config-if` (interfaces), `config-line` (consola/VTY), `config-router` (OSPF/BGP/EIGRP), `config-vlan` y `config-ext-nacl`. El prefijo `do` permite ejecutar comandos `show` sin abandonar el submodo actual (ej. `do show ip int brief`).

---

## 3. Configuración Inicial, Endurecimiento Base y SSHv2

Antes de conectar un equipo a la red corporativa, debe eliminarse la exposición por Telnet, asegurar el acceso por consola y habilitar cifrado fuerte para administración remota.

```cisco
enable
configure terminal
hostname R1-CORE
no ip domain-lookup
enable secret Class#2026
service password-encryption
security passwords min-length 10
banner motd ^ACCESO RESTRINGIDO - SOLO PERSONAL AUTORIZADO^

! Consola segura con registro síncrono para que los logs no interrumpan comandos
line console 0
 logging synchronous
 exec-timeout 10 0
 password Console#2026
 login

! Habilitar SSHv2, deshabilitar Telnet y proteger líneas VTY
ip domain-name empresa.local
username admin privilege 15 secret Cisco#2026
crypto key generate rsa modulus 2048
ip ssh version 2
ip ssh time-out 60
ip ssh authentication-retries 3
line vty 0 4
 login local
 transport input ssh
 exec-timeout 10 0
 exit
write memory
```

**Puntos críticos de diseño:**
- `enable secret` utiliza cifrado moderno (Type 5 MD5 o Type 8/9 PBKDF2/scrypt en IOS-XE) a diferencia del obsoleto `enable password` (Type 7 reversible).
- `no ip domain-lookup` evita que un comando mal escrito sea interpretado como un nombre DNS y congele la terminal intentando resolverlo vía broadcast `255.255.255.255`.
- `transport input ssh` deshabilita explícitamente Telnet (texto plano) en todas las sesiones virtuales.

---

## 4. Switching L2: VLANs, Troncales 802.1Q, STP, EtherChannel y Seguridad

En el plano de capa 2, los errores más destructivos provienen de bucles de switching (tormentas de broadcast) y enlaces troncales mal negociados. La configuración determinista desactiva DTP (*Dynamic Trunking Protocol*) y protege los puertos de usuario con **PortFast**, **BPDU Guard**, **DHCP Snooping** y **DAI (Dynamic ARP Inspection)**.

```cisco
! Crear VLANs y separar la VLAN nativa de gestión de la VLAN 1 predeterminada
vlan 10
 name VENTAS
vlan 20
 name INGENIERIA
vlan 99
 name NATIVA_MGMT

! Puertos de acceso: convergencia inmediata con PortFast y protección BPDU Guard
interface range GigabitEthernet0/1 - 2
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown

! Troncal 802.1Q explícito desactivando negociación DTP y podando VLANs innecesarias
interface GigabitEthernet0/0
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,99
 switchport nonegotiate
 no shutdown

! EtherChannel LACP (IEEE 802.3ad) y balanceo por IP origen-destino
port-channel load-balance src-dst-ip
interface range GigabitEthernet0/3 - 4
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 99
 channel-group 1 mode active
 lacp rate fast
interface Port-channel1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 99

! Rapid PVST+ y selección determinista del Root Bridge (prioridad 24576/28672)
spanning-tree mode rapid-pvst
spanning-tree vlan 10,20 root primary
spanning-tree portfast bpduguard default
```

### Seguridad de Capa 2: Port Security, DHCP Snooping y DAI

```cisco
interface GigabitEthernet0/5
 description Puesto de Trabajo Usuario
 switchport mode access
 switchport access vlan 10
 switchport port-security
 switchport port-security maximum 2
 switchport port-security mac-address sticky
 switchport port-security violation restrict

! Proteger contra servidores DHCP falsos (Rogue DHCP) y ARP Spoofing
ip dhcp snooping
ip dhcp snooping vlan 10,20
no ip dhcp snooping information option
ip arp inspection vlan 10,20

interface GigabitEthernet0/0
 description Uplink hacia Router/Core confiable
 ip dhcp snooping trust
 ip arp inspection trust
```

**Nota operativa clave:** El comando `no ip dhcp snooping information option` es fundamental en switches de acceso L2 que no actúan como DHCP Relay. Por defecto, IOS inserta la Opción 82 con dirección `giaddr = 0.0.0.0`, lo que provoca que muchos routers Cisco IOS actuando como servidor DHCP descarten las peticiones si no tienen `ip dhcp relay information trust-all`.

---

## 5. Enrutamiento IPv4/IPv6: Estático, OSPFv2/v3, HSRP y Servicios IP

En capa 3, **OSPFv2/OSPFv3** utiliza el ancho de banda acumulado para calcular el coste (`Reference Bandwidth / Interface Bandwidth`). Dado que el valor de referencia por defecto es `100 Mbps`, tanto un enlace FastEthernet como uno de 10 Gbps obtendrían coste `1`. Ajustar `auto-cost reference-bandwidth 1000` (o `10000` en núcleos 10G) en **todos los routers** del dominio OSPF corrige esta distorsión.

```cisco
! Rutas estáticas (principal y ruta flotante de respaldo con AD 250)
ip route 0.0.0.0 0.0.0.0 203.0.113.1
ip route 0.0.0.0 0.0.0.0 198.51.100.1 250
ip route 172.16.20.0 255.255.255.0 GigabitEthernet0/1 10.0.0.2

! OSPFv2 (referencia 1 Gbps, passive-interface por defecto para no enviar Hellos a LANs)
router ospf 1
 router-id 1.1.1.1
 auto-cost reference-bandwidth 1000
 passive-interface default
 no passive-interface GigabitEthernet0/0
 network 10.0.0.0 0.0.0.3 area 0
 default-information originate

! Ajuste OSPF directo en interfaz (reduce errores de wildcard y acelera convergencia P2P)
interface GigabitEthernet0/0
 ip ospf 1 area 0
 ip ospf network point-to-point

! OSPFv3 para IPv6
ipv6 unicast-routing
ipv6 router ospf 1
 router-id 1.1.1.1
interface GigabitEthernet0/0
 ipv6 address 2001:db8:12::1/64
 ipv6 ospf 1 area 0

! Redundancia de Primer Salto (HSRPv2) para puerta de enlace LAN
interface GigabitEthernet0/1
 ip address 192.168.10.2 255.255.255.0
 standby version 2
 standby 10 ip 192.168.10.1
 standby 10 priority 110
 standby 10 preempt
```

### Servicios IP Esenciales (DHCP, NAT/PAT, NTP, Syslog y SNMPv3) y ACLs

```cisco
! Servidor DHCPv4 con exclusiones y Relay hacia servidor centralizado
ip dhcp excluded-address 192.168.10.1 192.168.10.10
ip dhcp pool LAN_CORP
 network 192.168.10.0 255.255.255.0
 default-router 192.168.10.1
 dns-server 8.8.8.8 1.1.1.1
 lease 1 0 0

interface GigabitEthernet0/2
 description LAN sin servidor DHCP local
 ip helper-address 10.10.50.10

! NAT Dinámico con Sobrecarga (PAT)
access-list 10 permit 192.168.10.0 0.0.0.255
interface GigabitEthernet0/1
 ip nat inside
interface GigabitEthernet0/0
 ip nat outside
ip nat inside source list 10 interface GigabitEthernet0/0 overload

! Sincronización horaria, auditoría Syslog y SNMPv3 cifrado (AuthPriv)
ntp server 10.10.99.5 prefer
service timestamps log datetime msec
logging host 10.10.99.10
logging trap informational
snmp-server group NOC v3 priv
snmp-server user monitor NOC v3 auth sha AuthPass123! priv aes 128 PrivPass123!

! ACL Extendida cerca del ORIGEN (regla implícita deny any al final)
ip access-list extended ACL-FILTRO-LAN
 remark Permitir web y DNS hacia fuera; denegar y auditar Telnet
 deny tcp 192.168.10.0 0.0.0.255 any eq telnet log
 permit tcp 192.168.10.0 0.0.0.255 any eq www
 permit tcp 192.168.10.0 0.0.0.255 any eq 443
 permit udp 192.168.10.0 0.0.0.255 any eq domain
 deny ip any any log

interface GigabitEthernet0/1
 ip access-group ACL-FILTRO-LAN in
```

---

## 6. Matriz Maestra de Comandos `show` y Verificación en Vivo

| Propósito de Diagnóstico | Comando Exacto | Qué Validar en la Salida |
| :--- | :--- | :--- |
| **Resumen rápido L1/L3** | `show ip interface brief` | Estado `up / up` y dirección IP asignada esperada |
| **Errores físicos y MTU** | `show interfaces <intf>` | Contadores `CRC`, `input errors`, `MTU 1500`, `Full-duplex` |
| **Tabla de rutas / RIB** | `show ip route` | Códigos `C`, `L`, `S*`, `O`, `IA`, `D`, `B` y Distancia Administrativa |
| **Vecinos CDP / LLDP** | `show cdp neighbors detail` / `show lldp neighbors` | Plataforma remota, puerto físico conectado e IP de gestión |
| **Adyacencias OSPF** | `show ip ospf neighbor` | Estado `FULL` (`FULL/ -` en P2P) y tiempo `Dead Time` regresivo |
| **VLANs y Trunks** | `show vlan brief` / `show interfaces trunk` | Puertos asignados, VLAN nativa coincidente y lista en `forwarding` |
| **EtherChannel** | `show etherchannel summary` | Flags `SU` en el `Port-Channel` y `(P)` (*bundled*) en miembros |
| **Spanning Tree** | `show spanning-tree` | Root Bridge ID, Root Port y estados `FWD` / `BLK` |
| **Traducciones NAT / DHCP** | `show ip nat translations` / `show ip dhcp binding` | Mapeos activos `Inside global` / `Inside local` y leases activos |
| **Seguridad L2 y SSH** | `show port-security` / `show ip ssh` | Contadores de violación en `0` y versión `2.0` activa |

### Ejemplo de Salida Real de Verificación Combinada

```text
R1-CORE# show ip ospf neighbor

Neighbor ID     Pri   State           Dead Time   Address         Interface
2.2.2.2           0   FULL/  -        00:00:34    10.0.0.2        GigabitEthernet0/0

SW1-ACCESO# show etherchannel summary
Flags:  D - down        P - bundled in port-channel
        I - stand-alone s - suspended
        R - Layer3      S - Layer2
        U - in use      N - not in use, no aggregation
Group  Port-channel  Protocol    Ports
------+-------------+-----------+-----------------------------------------------
1      Po1(SU)         LACP      Gi0/3(P)    Gi0/4(P)
```

---

## 7. Escenario Práctico: Despliegue Seguro de Acceso y Uplink OSPF en Sucursal Nueva

**Situación:** Debes provisionar un switch de acceso `SW-SUC1` conectado mediante dos enlaces troncales LACP a un router `R-SUC1` con subinterfaces *Router-on-a-Stick* para VLAN 10 (`192.168.10.0/24`) y VLAN 20 (`192.168.20.0/24`), protegiendo los puertos de escritorio frente a bucles y servidores DHCP no autorizados.

1. En `SW-SUC1`, crea las VLANs `10`, `20` y `99`, configura `Po1` en modo `active` LACP como `trunk` con `native vlan 99` y `nonegotiate`, y activa `ip dhcp snooping trust` únicamente en `Po1`.
2. En los puertos de usuario `Gi0/1 - 24`, aplica `switchport mode access`, `spanning-tree portfast`, `spanning-tree bpduguard enable` y `port-security maximum 2`.
3. En `R-SUC1`, configura subinterfaces `Gi0/0.10` (`encapsulation dot1Q 10`), `Gi0/0.20` (`encapsulation dot1Q 20`) y `Gi0/0.99` (`encapsulation dot1Q 99 native`).
4. Valida la agregación con `show etherchannel summary` confirmando `Po1(SU)` y `(P)` en ambos enlaces físicos; si uno aparece como `(s)` o `(I)`, verifica que ambos extremos compartan exactamente velocidad, dúplex y VLANs permitidas.

---

## 8. Errores Comunes y Troubleshooting en Producción

1. **Olvidar `write memory` (`copy running-config startup-config`) tras una ventana de mantenimiento:** Un corte eléctrico semanas después revierte el equipo al estado previo, destruyendo cambios críticos. Verifica siempre con `show archive config differences` antes de cerrar el ticket.
2. **Desajuste de `auto-cost reference-bandwidth` en OSPF:** Modificar el ancho de banda de referencia solo en algunos routers provoca rutas asimétricas o subóptimas entre enlaces 1G y 10G.
3. **Aplicar `ip access-group` en una interfaz sin ruta de retorno o bloqueando tráfico legítimo por el `deny ip any any` implícito:** Siempre recuerda añadir `permit` explícito para tráfico autorizado o incluir el protocolo de enrutamiento (OSPF/BGP) si la ACL filtra enlaces de tránsito.
4. **Configurar `channel-group mode on` en un extremo y `mode active` (LACP) en el otro:** Nunca forman Port-Channel porque `on` no envía tramas LACPDU; ambos lados deben usar LACP (`active`/`active` o `active`/`passive`).

---

## 9. Checklist de Dominio y Verificación Rápida

- [ ] Diferencio RAM (`running-config`), NVRAM (`startup-config`), Flash (imagen IOS) y ROM (POST/ROMMON).
- [ ] Aseguro acceso administrativo únicamente por SSHv2 con llaves RSA >= 2048 bits y `login local`.
- [ ] Desactivo DTP (`nonegotiate`) y muevo la VLAN nativa fuera de la VLAN 1 en todos los troncales.
- [ ] Habilito `portfast` + `bpduguard` en puertos de acceso y `dhcp snooping trust` solo en uplinks confiables.
- [ ] Valido adyacencias OSPF (`FULL`), enlaces LACP (`SU` / `P`) y traducciones NAT/PAT con comandos `show`.
