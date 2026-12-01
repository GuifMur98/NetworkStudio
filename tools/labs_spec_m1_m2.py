# -*- coding: utf-8 -*-
"""
Especificación de laboratorios CCNA para Módulos 1 y 2 (Labs 02 al 08)
"""

LABS_M1_M2 = [
    {
        "slug": "lab-02-subnetting-y-vlsm",
        "order": 2,
        "module": "m01-fundamentos",
        "title": "Subnetting con VLSM e implementación en routers",
        "level": "Inicial",
        "duration": 50,
        "summary": "Calcula e implementa un esquema VLSM a partir de 192.168.1.0/24 para dos LANs y un enlace WAN entre dos routers.",
        "examTopics": ["1.4", "1.6", "3.1"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "R1", "template": "vios-l3", "x": -160, "y": 0},
            {"name": "R2", "template": "vios-l3", "x": 160, "y": 0},
            {"name": "SW1", "template": "vios-l2", "x": -160, "y": 140},
            {"name": "SW2", "template": "vios-l2", "x": 160, "y": 140},
            {"name": "PC1", "template": "vpcs", "x": -160, "y": 260},
            {"name": "PC2", "template": "vpcs", "x": 160, "y": 260},
        ],
        "links": [
            {"a": "R1", "aPort": 0, "b": "R2", "bPort": 0},
            {"a": "R1", "aPort": 1, "b": "SW1", "bPort": 0},
            {"a": "R2", "aPort": 1, "b": "SW2", "bPort": 0},
            {"a": "SW1", "aPort": 1, "b": "PC1", "bPort": 0},
            {"a": "SW2", "aPort": 1, "b": "PC2", "bPort": 0},
        ],
        "addressing": [
            {"device": "R1", "interface": "Gi0/0", "ip": "192.168.1.193/30"},
            {"device": "R1", "interface": "Gi0/1", "ip": "192.168.1.1/25"},
            {"device": "R2", "interface": "Gi0/0", "ip": "192.168.1.194/30"},
            {"device": "R2", "interface": "Gi0/1", "ip": "192.168.1.129/26"},
            {"device": "PC1", "interface": "Ethernet0", "ip": "192.168.1.10/25", "gateway": "192.168.1.1"},
            {"device": "PC2", "interface": "Ethernet0", "ip": "192.168.1.140/26", "gateway": "192.168.1.129"},
        ],
        "tasks": [
            "Calcular el esquema VLSM dividiendo 192.168.1.0/24: LAN1 (100 hosts -> /25), LAN2 (50 hosts -> /26) y enlace WAN (2 hosts -> /30).",
            "Configurar hostname y contraseñas básicas en R1 y R2.",
            "Asignar las IPs y máscaras correspondientes a las interfaces GigabitEthernet de R1 y R2 y levantarlas con no shutdown.",
            "Configurar direccionamiento estático en PC1 y PC2 con sus respectivos default gateways.",
            "Configurar una ruta estática en R1 hacia la LAN2 y en R2 hacia la LAN1 para lograr conectividad extremo a extremo.",
            "Verificar conectividad con ping entre PC1 y PC2 y validar tablas de enrutamiento.",
        ],
        "checks": [
            {"device": "R1", "command": "show ip interface brief", "contains": ["192.168.1.1", "192.168.1.193", "up"], "points": 15},
            {"device": "R2", "command": "show ip interface brief", "contains": ["192.168.1.129", "192.168.1.194", "up"], "points": 15},
            {"device": "R1", "command": "show ip route static", "contains": ["192.168.1.128/26"], "points": 10},
            {"device": "R2", "command": "show ip route static", "contains": ["192.168.1.0/25"], "points": 10},
        ],
        "guide": """# Subnetting con VLSM e implementación en routers

## Objetivos

- Diseñar un esquema de direccionamiento con Máscara de Subred de Longitud Variable (VLSM) sin desperdicio de direcciones.
- Configurar interfaces en routers Cisco con prefijos /25, /26 y /30.
- Establecer enrutamiento estático bidireccional entre subredes remotas.
- Comprobar la conectividad IP extremo a extremo entre hosts en subredes distintas.

## Topología

```text
[PC1] --- Gi0/1 [SW1] Gi0/0 --- (Gi0/1) [R1] (Gi0/0) === (Gi0/0) [R2] (Gi0/1) --- Gi0/0 [SW2] Gi0/1 --- [PC2]
```

- R1 y R2 son routers vIOS L3 conectados punto a punto mediante Gi0/0.
- LAN 1 (conectada a R1 Gi0/1) requiere hasta 100 hosts.
- LAN 2 (conectada a R2 Gi0/1) requiere hasta 50 hosts.
- El enlace WAN entre R1 y R2 requiere exactamente 2 hosts utilizables.

## Direccionamiento

| Equipo | Interfaz | Dirección IP | Máscara de Red | Default Gateway |
|---|---|---|---|---|
| R1 | Gi0/0 | 192.168.1.193 | 255.255.255.252 (/30) | — |
| R1 | Gi0/1 | 192.168.1.1 | 255.255.255.128 (/25) | — |
| R2 | Gi0/0 | 192.168.1.194 | 255.255.255.252 (/30) | — |
| R2 | Gi0/1 | 192.168.1.129 | 255.255.255.192 (/26) | — |
| PC1 | Eth0 | 192.168.1.10 | 255.255.255.128 (/25) | 192.168.1.1 |
| PC2 | Eth0 | 192.168.1.140 | 255.255.255.192 (/26) | 192.168.1.129 |

## Tareas

### Tarea 1 — Configuración de R1
1. Entra al modo privilegiado y accede al modo de configuración global.
2. Asigna el hostname R1.
3. Configura la interfaz Gi0/0 con la IP WAN 192.168.1.193 255.255.255.252.
4. Configura Gi0/1 con la IP de LAN 192.168.1.1 255.255.255.128.
5. Agrega una ruta estática hacia la LAN2 (192.168.1.128/26) usando como siguiente salto 192.168.1.194.

### Tarea 2 — Configuración de R2
1. Asigna el hostname R2.
2. Configura Gi0/0 con 192.168.1.194 255.255.255.252.
3. Configura Gi0/1 con 192.168.1.129 255.255.255.192.
4. Agrega una ruta estática hacia la LAN1 (192.168.1.0/25) usando como siguiente salto 192.168.1.193.

### Tarea 3 — Configuración de Clientes y Verificación
1. En PC1 ejecuta: `ip 192.168.1.10/25 192.168.1.1`
2. En PC2 ejecuta: `ip 192.168.1.140/26 192.168.1.129`
3. Haz ping desde PC1 a su gateway (192.168.1.1) y luego a PC2 (192.168.1.140).

## Verificación

- `show ip interface brief` en R1 y R2 para confirmar estado up/up y las direcciones IP configuradas.
- `show ip route static` en ambos routers para validar la presencia de las subredes remotas.
- `ping 192.168.1.140` desde PC1 confirmando respuesta exitosa de PC2.

## Preguntas de repaso

1. ¿Por qué se utiliza una máscara /30 en lugar de /24 en un enlace punto a punto?
   *Para conservar espacio de direccionamiento, ya que /30 provee exactamente 2 direcciones de host útiles.*
2. Si la LAN 2 necesitara crecer a 70 hosts, ¿qué prefijo CIDR mínimo debería emplearse?
   *Se requeriría un prefijo /25, ya que 2^7 - 2 = 126 hosts (un /26 solo soporta 62 hosts).*
3. ¿Qué comando de verificación en IOS muestra la máscara en formato decimal junto a la subred?
   *El comando `show ip route` o `show ip interface <nombre>`.*
""",
        "solution": """# Solución — Subnetting con VLSM

## R1

```text
enable
configure terminal
hostname R1
enable secret class
interface GigabitEthernet0/0
 description Enlace WAN hacia R2
 ip address 192.168.1.193 255.255.255.252
 no shutdown
 exit
interface GigabitEthernet0/1
 description LAN 1 (100 hosts)
 ip address 192.168.1.1 255.255.255.128
 no shutdown
 exit
ip route 192.168.1.128 255.255.255.192 192.168.1.194
end
copy running-config startup-config
```

## R2

```text
enable
configure terminal
hostname R2
enable secret class
interface GigabitEthernet0/0
 description Enlace WAN hacia R1
 ip address 192.168.1.194 255.255.255.252
 no shutdown
 exit
interface GigabitEthernet0/1
 description LAN 2 (50 hosts)
 ip address 192.168.1.129 255.255.255.192
 no shutdown
 exit
ip route 192.168.1.0 255.255.255.128 192.168.1.193
end
copy running-config startup-config
```

## PC1 y PC2 (VPCS)

```text
PC1> ip 192.168.1.10/25 192.168.1.1
PC2> ip 192.168.1.140/26 192.168.1.129
PC1> ping 192.168.1.140
```
"""
    },

    {
        "slug": "lab-03-ipv6-y-rutas-estaticas",
        "order": 3,
        "module": "m01-fundamentos",
        "title": "Direccionamiento IPv6 y rutas estáticas",
        "level": "Inicial",
        "duration": 45,
        "summary": "Habilita enrutamiento IPv6 unicast, configura direcciones Global Unicast y Link-Local fijas, y establece rutas estáticas IPv6 entre dos routers.",
        "examTopics": ["1.8", "1.9", "3.2"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "R1", "template": "vios-l3", "x": -160, "y": 0},
            {"name": "R2", "template": "vios-l3", "x": 160, "y": 0},
            {"name": "PC1", "template": "vpcs", "x": -160, "y": 180},
            {"name": "PC2", "template": "vpcs", "x": 160, "y": 180},
        ],
        "links": [
            {"a": "R1", "aPort": 0, "b": "R2", "bPort": 0},
            {"a": "R1", "aPort": 1, "b": "PC1", "bPort": 0},
            {"a": "R2", "aPort": 1, "b": "PC2", "bPort": 0},
        ],
        "addressing": [
            {"device": "R1", "interface": "Gi0/0", "ip": "2001:db8:acad:12::1/64"},
            {"device": "R1", "interface": "Gi0/1", "ip": "2001:db8:acad:1::1/64"},
            {"device": "R2", "interface": "Gi0/0", "ip": "2001:db8:acad:12::2/64"},
            {"device": "R2", "interface": "Gi0/1", "ip": "2001:db8:acad:2::1/64"},
            {"device": "PC1", "interface": "Ethernet0", "ip": "2001:db8:acad:1::10/64", "gateway": "2001:db8:acad:1::1"},
            {"device": "PC2", "interface": "Ethernet0", "ip": "2001:db8:acad:2::10/64", "gateway": "2001:db8:acad:2::1"},
        ],
        "tasks": [
            "Habilitar el reenvío IPv6 global con ipv6 unicast-routing en R1 y R2.",
            "Configurar direcciones IPv6 Global Unicast y Link-Local (fe80::1 en R1, fe80::2 en R2) en las interfaces.",
            "Configurar rutas estáticas IPv6 para permitir la comunicación entre LAN 1 y LAN 2.",
            "Configurar direcciones IPv6 en PC1 y PC2 y validar conectividad con ping IPv6.",
        ],
        "checks": [
            {"device": "R1", "command": "show ipv6 interface brief", "contains": ["2001:DB8:ACAD:1::1", "2001:DB8:ACAD:12::1", "FE80::1", "up"], "points": 15},
            {"device": "R2", "command": "show ipv6 interface brief", "contains": ["2001:DB8:ACAD:2::1", "2001:DB8:ACAD:12::2", "FE80::2", "up"], "points": 15},
            {"device": "R1", "command": "show ipv6 route static", "contains": ["2001:DB8:ACAD:2::/64"], "points": 10},
            {"device": "R2", "command": "show ipv6 route static", "contains": ["2001:DB8:ACAD:1::/64"], "points": 10},
        ],
        "guide": """# Direccionamiento IPv6 y rutas estáticas

## Objetivos

- Habilitar el enrutador IPv6 en Cisco IOS.
- Configurar direcciones IPv6 Global Unicast (GUA) y direcciones Link-Local fijas.
- Configurar rutas estáticas IPv6 hacia redes remotas.
- Comprobar la resolución de vecinos IPv6 (NDP) y la conectividad extremo a extremo con ping.

## Topología

```text
[PC1] --- (Gi0/1) [R1] (Gi0/0) === (Gi0/0) [R2] (Gi0/1) --- [PC2]
```

## Direccionamiento

| Equipo | Interfaz | Dirección IPv6 GUA | Link-Local | Gateway |
|---|---|---|---|---|
| R1 | Gi0/0 | 2001:db8:acad:12::1/64 | fe80::1 | — |
| R1 | Gi0/1 | 2001:db8:acad:1::1/64 | fe80::1 | — |
| R2 | Gi0/0 | 2001:db8:acad:12::2/64 | fe80::2 | — |
| R2 | Gi0/1 | 2001:db8:acad:2::1/64 | fe80::2 | — |
| PC1 | Eth0 | 2001:db8:acad:1::10/64 | Auto | 2001:db8:acad:1::1 |
| PC2 | Eth0 | 2001:db8:acad:2::10/64 | Auto | 2001:db8:acad:2::1 |

## Tareas

### Tarea 1 — Habilitar IPv6 y direccionamiento en R1
1. Activa el enrutamiento IPv6 con `ipv6 unicast-routing`.
2. Asigna las direcciones GUA y la dirección Link-Local `fe80::1 link-local` en Gi0/0 y Gi0/1.
3. Agrega la ruta estática hacia la LAN de R2: `ipv6 route 2001:db8:acad:2::/64 2001:db8:acad:12::2`.

### Tarea 2 — Configuración de R2
1. Activa `ipv6 unicast-routing`.
2. Asigna las direcciones GUA y `fe80::2 link-local` en Gi0/0 y Gi0/1.
3. Agrega la ruta estática hacia la LAN de R1: `ipv6 route 2001:db8:acad:1::/64 2001:db8:acad:12::1`.

### Tarea 3 — Configuración de Clientes y Verificación
1. En PC1 ejecuta: `ip 2001:db8:acad:1::10/64 2001:db8:acad:1::1`
2. En PC2 ejecuta: `ip 2001:db8:acad:2::10/64 2001:db8:acad:2::1`
3. Haz ping desde PC1 a 2001:db8:acad:2::10.

## Verificación

- `show ipv6 interface brief` en ambos routers para validar que las interfaces están up y con sus IPs correctas.
- `show ipv6 route static` verificando la ruta hacia la subred remota.
- `ping 2001:db8:acad:2::10` desde PC1.

## Preguntas de repaso

1. ¿Qué sucede en un router Cisco si configuras direcciones IPv6 en interfaces sin ingresar `ipv6 unicast-routing`?
   *El router puede responder a pings en sus propias interfaces pero no reenviará paquetes IPv6 entre interfaces distintas.*
2. ¿Por qué es una buena práctica asignar una dirección Link-Local fija y nemotécnica (como fe80::1) en lugar de usar EUI-64?
   *Facilita la identificación visual en tablas de enrutamiento y la configuración de default gateways en los clientes.*
3. ¿Qué protocolo reemplaza a ARP en IPv6 para la resolución de direcciones de capa 2?
   *El protocolo Neighbor Discovery Protocol (NDP), usando mensajes Neighbor Solicitation (NS) y Neighbor Advertisement (NA).*
""",
        "solution": """# Solución — Direccionamiento IPv6 y rutas estáticas

## R1

```text
enable
configure terminal
hostname R1
ipv6 unicast-routing
interface GigabitEthernet0/0
 description Enlace WAN hacia R2
 ipv6 address 2001:db8:acad:12::1/64
 ipv6 address fe80::1 link-local
 no shutdown
 exit
interface GigabitEthernet0/1
 description LAN 1
 ipv6 address 2001:db8:acad:1::1/64
 ipv6 address fe80::1 link-local
 no shutdown
 exit
ipv6 route 2001:db8:acad:2::/64 2001:db8:acad:12::2
end
copy running-config startup-config
```

## R2

```text
enable
configure terminal
hostname R2
ipv6 unicast-routing
interface GigabitEthernet0/0
 description Enlace WAN hacia R1
 ipv6 address 2001:db8:acad:12::2/64
 ipv6 address fe80::2 link-local
 no shutdown
 exit
interface GigabitEthernet0/1
 description LAN 2
 ipv6 address 2001:db8:acad:2::1/64
 ipv6 address fe80::2 link-local
 no shutdown
 exit
ipv6 route 2001:db8:acad:1::/64 2001:db8:acad:12::1
end
copy running-config startup-config
```
"""
    },

    {
        "slug": "lab-04-vlans-y-trunking",
        "order": 4,
        "module": "m02-acceso-a-la-red",
        "title": "VLANs y enlaces troncales 802.1Q",
        "level": "Intermedio",
        "duration": 50,
        "summary": "Segmenta una red conmutada creando VLANs de acceso y establece un enlace troncal 802.1Q con VLAN nativa segura entre dos switches.",
        "examTopics": ["2.1", "2.2"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "SW1", "template": "vios-l2", "x": -160, "y": 0},
            {"name": "SW2", "template": "vios-l2", "x": 160, "y": 0},
            {"name": "PC1", "template": "vpcs", "x": -260, "y": 160},
            {"name": "PC2", "template": "vpcs", "x": -160, "y": 160},
            {"name": "PC3", "template": "vpcs", "x": 160, "y": 160},
            {"name": "PC4", "template": "vpcs", "x": 260, "y": 160},
        ],
        "links": [
            {"a": "SW1", "aPort": 0, "b": "SW2", "bPort": 0},
            {"a": "SW1", "aPort": 1, "b": "PC1", "bPort": 0},
            {"a": "SW1", "aPort": 2, "b": "PC2", "bPort": 0},
            {"a": "SW2", "aPort": 1, "b": "PC3", "bPort": 0},
            {"a": "SW2", "aPort": 2, "b": "PC4", "bPort": 0},
        ],
        "addressing": [
            {"device": "PC1", "interface": "Ethernet0", "ip": "192.168.10.10/24"},
            {"device": "PC2", "interface": "Ethernet0", "ip": "192.168.20.10/24"},
            {"device": "PC3", "interface": "Ethernet0", "ip": "192.168.10.20/24"},
            {"device": "PC4", "interface": "Ethernet0", "ip": "192.168.20.20/24"},
        ],
        "tasks": [
            "Crear las VLANs 10 (Ventas), 20 (Ingenieria) y 99 (Nativa-Gestion) en SW1 y SW2.",
            "Configurar los puertos de acceso asignando Gi0/1 a VLAN 10 y Gi0/2 a VLAN 20 en ambos switches.",
            "Configurar el enlace Gi0/0 entre SW1 y SW2 como trunk 802.1Q permanente con VLAN nativa 99.",
            "Restringir las VLANs permitidas en el trunk a solo las VLANs 10, 20 y 99.",
            "Verificar que PC1 pueda hacer ping a PC3 (misma VLAN 10), pero no a PC2 ni PC4.",
        ],
        "checks": [
            {"device": "SW1", "command": "show vlan brief", "contains": ["VLAN0010", "VLAN0020", "Gi0/1", "Gi0/2"], "points": 15},
            {"device": "SW2", "command": "show vlan brief", "contains": ["VLAN0010", "VLAN0020", "Gi0/1", "Gi0/2"], "points": 15},
            {"device": "SW1", "command": "show interfaces trunk", "contains": ["Gi0/0", "802.1q", "99", "10,20,99"], "points": 10},
            {"device": "SW2", "command": "show interfaces trunk", "contains": ["Gi0/0", "802.1q", "99", "10,20,99"], "points": 10},
        ],
        "guide": """# VLANs y enlaces troncales 802.1Q

## Objetivos

- Crear y nombrar VLANs en switches Cisco Catalyst.
- Asignar puertos en modo acceso a VLANs específicas.
- Configurar un enlace troncal 802.1Q manual y definir una VLAN nativa distinta de la VLAN 1 por seguridad.
- Filtrar la lista de VLANs permitidas (`allowed vlan`) en el trunk.
- Validar el aislamiento de tráfico entre VLANs distintas y la comunicación en la misma VLAN.

## Topología

```text
[PC1 (VLAN 10)] --- Gi0/1 [   SW1   ] Gi0/0 ====== Gi0/0 [   SW2   ] Gi0/1 --- [PC3 (VLAN 10)]
[PC2 (VLAN 20)] --- Gi0/2 [         ]                     [         ] Gi0/2 --- [PC4 (VLAN 20)]
```

## Direccionamiento

| Dispositivo | Interfaz | VLAN | Dirección IP |
|---|---|---|---|
| PC1 | Eth0 | 10 | 192.168.10.10/24 |
| PC2 | Eth0 | 20 | 192.168.20.10/24 |
| PC3 | Eth0 | 10 | 192.168.10.20/24 |
| PC4 | Eth0 | 20 | 192.168.20.20/24 |

## Tareas

### Tarea 1 — Creación de VLANs en SW1 y SW2
1. Crea las VLANs 10, 20 y 99 con sus nombres descriptivos:
   - VLAN 10: Ventas
   - VLAN 20: Ingenieria
   - VLAN 99: Nativa-Gestion

### Tarea 2 — Configuración de Puertos de Acceso
1. En SW1 y SW2 configura Gi0/1 en modo acceso en VLAN 10.
2. Configura Gi0/2 en modo acceso en VLAN 20.
3. Desactiva la negociación de trunking con `switchport nonegotiate`.

### Tarea 3 — Configuración del Enlace Troncal
1. Configura Gi0/0 en ambos switches como trunk 802.1Q explícito.
2. Cambia la VLAN nativa a 99 con `switchport trunk native vlan 99`.
3. Limita el paso de tráfico a las VLANs necesarias con `switchport trunk allowed vlan 10,20,99`.

## Verificación

- `show vlan brief` para verificar asignación de puertos Gi0/1 y Gi0/2.
- `show interfaces trunk` para confirmar estado de Gi0/0, encapsulación 802.1Q, VLAN nativa 99 y VLANs permitidas.
- Ping de PC1 a PC3 debe ser exitoso (192.168.10.10 -> 192.168.10.20).
- Ping de PC1 a PC2 o PC4 debe fallar (diferentes VLANs, sin router de capa 3).

## Preguntas de repaso

1. ¿Qué ocurre con las tramas pertenecientes a la VLAN nativa cuando cruzan un enlace troncal 802.1Q?
   *Por defecto viajan sin etiqueta (untagged) a través del enlace troncal.*
2. ¿Por qué es una recomendación de seguridad de Cisco cambiar la VLAN nativa por defecto (VLAN 1)?
   *Para mitigar ataques de VLAN Hopping (doble etiquetado 802.1Q).*
3. ¿Qué comando se utiliza para evitar que un puerto de switch envíe tramas DTP de negociación?
   *`switchport nonegotiate`.*
""",
        "solution": """# Solución — VLANs y enlaces troncales 802.1Q

## SW1

```text
enable
configure terminal
hostname SW1
vlan 10
 name Ventas
vlan 20
 name Ingenieria
vlan 99
 name Nativa-Gestion
exit
interface GigabitEthernet0/1
 description PC1 - Ventas
 switchport mode access
 switchport access vlan 10
 switchport nonegotiate
 no shutdown
exit
interface GigabitEthernet0/2
 description PC2 - Ingenieria
 switchport mode access
 switchport access vlan 20
 switchport nonegotiate
 no shutdown
exit
interface GigabitEthernet0/0
 description Trunk a SW2
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,99
 switchport nonegotiate
 no shutdown
end
copy running-config startup-config
```

## SW2

```text
enable
configure terminal
hostname SW2
vlan 10
 name Ventas
vlan 20
 name Ingenieria
vlan 99
 name Nativa-Gestion
exit
interface GigabitEthernet0/1
 description PC3 - Ventas
 switchport mode access
 switchport access vlan 10
 switchport nonegotiate
 no shutdown
exit
interface GigabitEthernet0/2
 description PC4 - Ingenieria
 switchport mode access
 switchport access vlan 20
 switchport nonegotiate
 no shutdown
exit
interface GigabitEthernet0/0
 description Trunk a SW1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,99
 switchport nonegotiate
 no shutdown
end
copy running-config startup-config
```
"""
    },

    {
        "slug": "lab-05-enrutamiento-inter-vlan",
        "order": 5,
        "module": "m02-acceso-a-la-red",
        "title": "Enrutamiento entre VLANs (Router-on-a-Stick)",
        "level": "Intermedio",
        "duration": 55,
        "summary": "Configura subinterfaces 802.1Q en un router Cisco y un enlace troncal en el switch para permitir el enrutamiento inter-VLAN.",
        "examTopics": ["2.1", "2.2", "3.1"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "R1", "template": "vios-l3", "x": 0, "y": -120},
            {"name": "SW1", "template": "vios-l2", "x": 0, "y": 20},
            {"name": "PC1", "template": "vpcs", "x": -160, "y": 160},
            {"name": "PC2", "template": "vpcs", "x": 160, "y": 160},
        ],
        "links": [
            {"a": "R1", "aPort": 0, "b": "SW1", "bPort": 0},
            {"a": "SW1", "aPort": 1, "b": "PC1", "bPort": 0},
            {"a": "SW1", "aPort": 2, "b": "PC2", "bPort": 0},
        ],
        "addressing": [
            {"device": "R1", "interface": "Gi0/0.10", "ip": "192.168.10.1/24"},
            {"device": "R1", "interface": "Gi0/0.20", "ip": "192.168.20.1/24"},
            {"device": "R1", "interface": "Gi0/0.99", "ip": "192.168.99.1/24"},
            {"device": "PC1", "interface": "Ethernet0", "ip": "192.168.10.10/24", "gateway": "192.168.10.1"},
            {"device": "PC2", "interface": "Ethernet0", "ip": "192.168.20.10/24", "gateway": "192.168.20.1"},
        ],
        "tasks": [
            "Crear las VLANs 10 y 20 en SW1 y asignar los puertos Gi0/1 (VLAN 10) y Gi0/2 (VLAN 20).",
            "Configurar Gi0/0 de SW1 como enlace troncal 802.1Q hacia el router R1.",
            "En R1, activar la interfaz física Gi0/0 sin dirección IP (no shutdown).",
            "Crear subinterfaces Gi0/0.10 y Gi0/0.20 con encapsulación dot1q y asignar sus respectivas IPs de gateway.",
            "Configurar PC1 y PC2 con sus direcciones y gateways y verificar conectividad inter-VLAN con ping.",
        ],
        "checks": [
            {"device": "SW1", "command": "show interfaces trunk", "contains": ["Gi0/0", "802.1q"], "points": 15},
            {"device": "R1", "command": "show ip interface brief", "contains": ["Gi0/0.10", "192.168.10.1", "Gi0/0.20", "192.168.20.1", "up"], "points": 25},
            {"device": "R1", "command": "show ip route connected", "contains": ["192.168.10.0/24", "192.168.20.0/24"], "points": 10},
        ],
        "guide": """# Enrutamiento entre VLANs (Router-on-a-Stick)

## Objetivos

- Segmentar tráfico en VLANs en el switch de acceso.
- Configurar un enlace troncal entre un switch y un router Cisco.
- Crear y configurar subinterfaces virtuales 802.1Q en el router.
- Probar el enrutamiento inter-VLAN entre dos subredes IP distintas.

## Topología

```text
                  [      R1 (vIOS L3)      ]
                             | Gi0/0 (Trunk 802.1Q subinterfaces)
                  [      SW1 (vIOS L2)     ]
                     /                     \\
        Gi0/1 (VLAN 10)                  Gi0/2 (VLAN 20)
                  /                         \\
           [PC1 (Ventas)]             [PC2 (Soporte)]
```

## Direccionamiento

| Equipo | Interfaz / Subinterfaz | VLAN ID | Dirección IP | Default Gateway |
|---|---|---|---|---|
| R1 | Gi0/0.10 | 10 | 192.168.10.1/24 | — |
| R1 | Gi0/0.20 | 20 | 192.168.20.1/24 | — |
| R1 | Gi0/0.99 | 99 (Nativa) | 192.168.99.1/24 | — |
| PC1 | Ethernet0 | 10 | 192.168.10.10/24 | 192.168.10.1 |
| PC2 | Ethernet0 | 20 | 192.168.20.10/24 | 192.168.20.1 |

## Tareas

### Tarea 1 — Configuración del Switch
1. Crea las VLANs 10, 20 y 99 en SW1.
2. Coloca Gi0/1 en VLAN 10 y Gi0/2 en VLAN 20 como puertos access.
3. Configura Gi0/0 en modo trunk hacia R1 con nativa 99.

### Tarea 2 — Configuración del Router (ROAS)
1. Enciende la interfaz física Gi0/0 sin asignarle dirección IP (`no shutdown`).
2. Crea la subinterfaz `interface GigabitEthernet0/0.10`:
   - `encapsulation dot1Q 10`
   - `ip address 192.168.10.1 255.255.255.0`
3. Crea la subinterfaz `interface GigabitEthernet0/0.20`:
   - `encapsulation dot1Q 20`
   - `ip address 192.168.20.1 255.255.255.0`
4. Crea la subinterfaz de gestión nativa `interface GigabitEthernet0/0.99`:
   - `encapsulation dot1Q 99 native`
   - `ip address 192.168.99.1 255.255.255.0`

### Tarea 3 — Verificación de Clientes
1. En PC1: `ip 192.168.10.10/24 192.168.10.1`
2. En PC2: `ip 192.168.20.10/24 192.168.20.1`
3. Ejecuta ping desde PC1 a su gateway (192.168.10.1) y luego a PC2 (192.168.20.10).

## Verificación

- `show ip interface brief` en R1 confirmando que Gi0/0.10 y Gi0/0.20 están up/up.
- `show ip route` en R1 verificando las dos redes conectadas.
- Ping exitoso entre PC1 y PC2 a través del router.

## Preguntas de repaso

1. ¿Por qué la interfaz física Gi0/0 de R1 no debe tener una dirección IP configurada directamente?
   *Porque el tráfico viaja etiquetado en 802.1Q y debe ser procesado por las subinterfaces lógicas correspondientes a cada VLAN.*
2. ¿Qué comando asocia una subinterfaz a una VLAN y define el tipo de desencapsulado?
   *`encapsulation dot1Q <vlan-id>`.*
3. ¿Cuál es la principal limitación de la arquitectura Router-on-a-Stick en redes de gran escala?
   *El enlace físico único se convierte en un cuello de botella de ancho de banda y punto único de falla (resuelto en campus con Switches L3 y SVIs).*
""",
        "solution": """# Solución — Enrutamiento Router-on-a-Stick

## SW1

```text
enable
configure terminal
hostname SW1
vlan 10
 name Ventas
vlan 20
 name Soporte
vlan 99
 name Nativa
exit
interface GigabitEthernet0/1
 switchport mode access
 switchport access vlan 10
 no shutdown
exit
interface GigabitEthernet0/2
 switchport mode access
 switchport access vlan 20
 no shutdown
exit
interface GigabitEthernet0/0
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 99
 no shutdown
end
copy running-config startup-config
```

## R1

```text
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 description Trunk hacia SW1
 no ip address
 no shutdown
exit
interface GigabitEthernet0/0.10
 description Gateway VLAN 10 (Ventas)
 encapsulation dot1Q 10
 ip address 192.168.10.1 255.255.255.0
exit
interface GigabitEthernet0/0.20
 description Gateway VLAN 20 (Soporte)
 encapsulation dot1Q 20
 ip address 192.168.20.1 255.255.255.0
exit
interface GigabitEthernet0/0.99
 description VLAN Nativa
 encapsulation dot1Q 99 native
 ip address 192.168.99.1 255.255.255.0
exit
end
copy running-config startup-config
```
"""
    },

    {
        "slug": "lab-06-spanning-tree-root-bridge",
        "order": 6,
        "module": "m02-acceso-a-la-red",
        "title": "Spanning Tree Protocol: Elección del Root Bridge",
        "level": "Intermedio",
        "duration": 50,
        "summary": "Analiza la operación de STP en un triángulo de switches, manipula las prioridades del Bridge ID y asegura la elección del Root Bridge primario y secundario.",
        "examTopics": ["2.4"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "SW1", "template": "vios-l2", "x": 0, "y": -100},
            {"name": "SW2", "template": "vios-l2", "x": -160, "y": 100},
            {"name": "SW3", "template": "vios-l2", "x": 160, "y": 100},
        ],
        "links": [
            {"a": "SW1", "aPort": 0, "b": "SW2", "bPort": 0},
            {"a": "SW1", "aPort": 1, "b": "SW3", "bPort": 0},
            {"a": "SW2", "aPort": 1, "b": "SW3", "bPort": 1},
        ],
        "addressing": [
            {"device": "SW1", "interface": "VLAN1", "ip": "192.168.1.1/24"},
            {"device": "SW2", "interface": "VLAN1", "ip": "192.168.1.2/24"},
            {"device": "SW3", "interface": "VLAN1", "ip": "192.168.1.3/24"},
        ],
        "tasks": [
            "Configurar los enlaces entre los switches como trunks 802.1Q en Gi0/0 y Gi0/1.",
            "Observar el estado inicial de STP con show spanning-tree y verificar qué switch fue elegido Root Bridge por MAC address.",
            "Configurar SW1 como Root Bridge primario para la VLAN 1 (prioridad 4096 o spanning-tree vlan 1 root primary).",
            "Configurar SW2 como Root Bridge secundario para la VLAN 1 (prioridad 8192 o spanning-tree vlan 1 root secondary).",
            "Verificar que SW1 tenga todos sus puertos en estado Designated (FWD) y que SW3 tenga un puerto en estado Alternate (BLK).",
        ],
        "checks": [
            {"device": "SW1", "command": "show spanning-tree vlan 1", "contains": ["This bridge is the root", "4096", "Desg"], "points": 25},
            {"device": "SW2", "command": "show spanning-tree vlan 1", "contains": ["8192", "Root", "Desg"], "points": 15},
            {"device": "SW3", "command": "show spanning-tree vlan 1", "contains": ["Altn", "BLK"], "points": 10},
        ],
        "guide": """# Spanning Tree Protocol: Elección del Root Bridge

## Objetivos

- Comprender el funcionamiento del algoritmo Spanning Tree (STA).
- Identificar los componentes del Bridge ID (Prioridad, Extended System ID y MAC).
- Configurar manualmente el Root Bridge primario y secundario con prioridades IEEE 802.1D/802.1w.
- Verificar los roles de puerto: Root Port (RP), Designated Port (DP) y Alternate/Blocking Port (AP).

## Topología

```text
                  [ SW1 (Root Primario) ]
                   /                  \\
           Gi0/0  /                    \\  Gi0/1
                 /                      \\
 [ SW2 (Root Secundario) ] =========== [ SW3 (Bloqueo) ]
               Gi0/1                     Gi0/1
```

## Direccionamiento

| Switch | Prioridad VLAN 1 | Rol Esperado | SVI VLAN 1 |
|---|---|---|---|
| SW1 | 4096 | Root Bridge | 192.168.1.1/24 |
| SW2 | 8192 | Root Bridge Secundario | 192.168.1.2/24 |
| SW3 | 32768 (Default) | Non-Root (Puerto Bloqueado) | 192.168.1.3/24 |

## Tareas

### Tarea 1 — Configurar Enlaces Troncales
1. Configura Gi0/0 y Gi0/1 en SW1, SW2 y SW3 como trunks permanentes (`switchport trunk encapsulation dot1q`, `switchport mode trunk`).

### Tarea 2 — Análisis Inicial de STP
1. Ejecuta `show spanning-tree` en cada switch.
2. Identifica cuál switch es el root inicial y revisa su dirección MAC.

### Tarea 3 — Configuración de Prioridades STP
1. En SW1: `spanning-tree vlan 1 priority 4096` (o `spanning-tree vlan 1 root primary`).
2. En SW2: `spanning-tree vlan 1 priority 8192` (o `spanning-tree vlan 1 root secondary`).
3. En SW3 deja la prioridad por defecto (32768).

## Verificación

- `show spanning-tree vlan 1` en SW1 debe indicar "This bridge is the root" y ambos puertos Gi0/0 y Gi0/1 deben ser Designated (FWD).
- `show spanning-tree vlan 1` en SW3 debe mostrar su Root Port apuntando hacia SW1 y un puerto Alternate en estado BLK bloqueando el bucle.

## Preguntas de repaso

1. ¿Cuáles son los incrementos válidos para la prioridad de Spanning Tree en PVST+ y Rapid PVST+?
   *Múltiplos de 4096 (0, 4096, 8192, 12288, ..., 61440).*
2. En caso de empate en la prioridad del Bridge, ¿qué parámetro desempata la elección del Root Bridge?
   *La dirección MAC más baja del switch.*
3. ¿Cuál es el propósito del estado Alternate/Blocking en STP?
   *Evitar bucles de conmutación de capa 2 y tormentas de broadcast manteniendo un camino redundante listo en caso de falla.*
""",
        "solution": """# Solución — Spanning Tree Root Bridge

## SW1

```text
enable
configure terminal
hostname SW1
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 no shutdown
exit
spanning-tree mode pvst
spanning-tree vlan 1 priority 4096
end
copy running-config startup-config
```

## SW2

```text
enable
configure terminal
hostname SW2
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 no shutdown
exit
spanning-tree mode pvst
spanning-tree vlan 1 priority 8192
end
copy running-config startup-config
```

## SW3

```text
enable
configure terminal
hostname SW3
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 no shutdown
exit
spanning-tree mode pvst
end
copy running-config startup-config
```
"""
    },

    {
        "slug": "lab-07-etherchannel-lacp",
        "order": 7,
        "module": "m02-acceso-a-la-red",
        "title": "EtherChannel con protocolo LACP",
        "level": "Intermedio",
        "duration": 45,
        "summary": "Agrupa múltiples enlaces físicos entre switches en un canal lógico utilizando el protocolo estándar IEEE 802.3ad (LACP) y verifica el balanceo de carga.",
        "examTopics": ["2.3"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "SW1", "template": "vios-l2", "x": -160, "y": 0},
            {"name": "SW2", "template": "vios-l2", "x": 160, "y": 0},
        ],
        "links": [
            {"a": "SW1", "aPort": 0, "b": "SW2", "bPort": 0},
            {"a": "SW1", "aPort": 1, "b": "SW2", "bPort": 1},
        ],
        "addressing": [
            {"device": "SW1", "interface": "Port-channel1", "ip": "Capa 2 Trunk"},
            {"device": "SW2", "interface": "Port-channel1", "ip": "Capa 2 Trunk"},
        ],
        "tasks": [
            "Configurar los puertos Gi0/0 y Gi0/1 en SW1 para que pertenezcan al Port-Channel 1 usando LACP modo 'active'.",
            "Configurar los puertos Gi0/0 y Gi0/1 en SW2 para que pertenezcan al Port-Channel 1 usando LACP modo 'passive' (o 'active').",
            "Configurar la interfaz lógica Port-channel 1 como enlace troncal 802.1Q en ambos switches.",
            "Verificar el estado del EtherChannel con show etherchannel summary y show interfaces port-channel 1.",
        ],
        "checks": [
            {"device": "SW1", "command": "show etherchannel summary", "contains": ["Po1(SU)", "Gi0/0(P)", "Gi0/1(P)"], "points": 25},
            {"device": "SW2", "command": "show etherchannel summary", "contains": ["Po1(SU)", "Gi0/0(P)", "Gi0/1(P)"], "points": 25},
        ],
        "guide": """# EtherChannel con protocolo LACP

## Objetivos

- Comprender los beneficios de la agregación de enlaces (mayor ancho de banda y redundancia sin bloqueo por STP).
- Configurar LACP (Link Aggregation Control Protocol - IEEE 802.3ad).
- Comprender los modos de LACP: Active y Passive.
- Configurar el Port-Channel como enlace troncal 802.1Q.
- Diagnosticar problemas de consistencia de configuración entre puertos miembros.

## Topología

```text
[ SW1 ] ===== Gi0/0 y Gi0/1 (Port-Channel 1 - LACP) ===== [ SW2 ]
```

## Direccionamiento

Ambos switches operan en capa 2 con el canal de enlaces agregado como trunk.

## Tareas

### Tarea 1 — Configuración de SW1
1. Selecciona el rango de puertos físicos `interface range GigabitEthernet0/0 - 1`.
2. Asócialos al canal con: `channel-group 1 mode active`.
3. Entra a la interfaz lógica `interface port-channel 1`:
   - `switchport trunk encapsulation dot1q`
   - `switchport mode trunk`

### Tarea 2 — Configuración de SW2
1. Selecciona `interface range GigabitEthernet0/0 - 1`.
2. Asócialos con: `channel-group 1 mode active` (o `passive`).
3. Configura `interface port-channel 1` como trunk 802.1Q idéntico a SW1.

## Verificación

- `show etherchannel summary` debe mostrar los flags:
  - **S**: Layer 2
  - **U**: In use
  - **P**: Bundled in port-channel
- `show interfaces trunk` confirmando que Po1 es el único trunk visible para STP.

## Preguntas de repaso

1. ¿Qué combinaciones de modos LACP entre dos extremos logran formar con éxito un EtherChannel?
   *Active-Active y Active-Passive. (Passive-Passive no inicia la negociación y no forma el canal).*
2. ¿Qué protocolo propietario de Cisco compite con el estándar LACP?
   *PAgP (Port Aggregation Protocol), que utiliza los modos Auto y Desirable.*
3. Si un puerto miembro tiene una velocidad o modo dúplex diferente al resto, ¿qué sucede con el EtherChannel?
   *El puerto entra en estado de suspensión o queda fuera del agrupamiento debido a inconsistencia de parámetros.*
""",
        "solution": """# Solución — EtherChannel con LACP

## SW1

```text
enable
configure terminal
hostname SW1
default interface range GigabitEthernet0/0 - 1
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 channel-group 1 mode active
 no shutdown
exit
interface Port-channel 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 no shutdown
end
copy running-config startup-config
```

## SW2

```text
enable
configure terminal
hostname SW2
default interface range GigabitEthernet0/0 - 1
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 channel-group 1 mode active
 no shutdown
exit
interface Port-channel 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 no shutdown
end
copy running-config startup-config
```
"""
    },

    {
        "slug": "lab-08-descubrimiento-cdp-lldp",
        "order": 8,
        "module": "m02-acceso-a-la-red",
        "title": "Descubrimiento de vecinos: CDP y LLDP",
        "level": "Inicial",
        "duration": 40,
        "summary": "Habilita, configura y verifica los protocolos de descubrimiento de vecinos Cisco Discovery Protocol (CDP) y Link Layer Discovery Protocol (LLDP) en routers y switches.",
        "examTopics": ["2.5"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "R1", "template": "vios-l3", "x": 0, "y": -120},
            {"name": "SW1", "template": "vios-l2", "x": -140, "y": 40},
            {"name": "SW2", "template": "vios-l2", "x": 140, "y": 40},
        ],
        "links": [
            {"a": "R1", "aPort": 0, "b": "SW1", "bPort": 0},
            {"a": "R1", "aPort": 1, "b": "SW2", "bPort": 0},
            {"a": "SW1", "aPort": 1, "b": "SW2", "bPort": 1},
        ],
        "addressing": [
            {"device": "R1", "interface": "Gi0/0", "ip": "10.0.1.1/24"},
            {"device": "R1", "interface": "Gi0/1", "ip": "10.0.2.1/24"},
            {"device": "SW1", "interface": "VLAN1", "ip": "10.0.1.2/24"},
            {"device": "SW2", "interface": "VLAN1", "ip": "10.0.2.2/24"},
        ],
        "tasks": [
            "Verificar el estado global de CDP con show cdp neighbors en R1, SW1 y SW2.",
            "Deshabilitar CDP en una interfaz específica no orientada a equipos Cisco confiables.",
            "Habilitar el protocolo estándar LLDP de forma global con lldp run en los tres dispositivos.",
            "Configurar lldp transmit y lldp receive en las interfaces conectadas.",
            "Verificar la información de vecinos con show lldp neighbors y show lldp neighbors detail.",
        ],
        "checks": [
            {"device": "R1", "command": "show cdp neighbors", "contains": ["SW1", "SW2", "Gi 0/0", "Gi 0/1"], "points": 25},
            {"device": "R1", "command": "show lldp neighbors", "contains": ["SW1", "SW2"], "points": 25},
        ],
        "guide": """# Descubrimiento de vecinos: CDP y LLDP

## Objetivos

- Diferenciar entre CDP (propietario de Cisco) y LLDP (estándar IEEE 802.1AB).
- Habilitar y deshabilitar protocolos de descubrimiento tanto de forma global como por interfaz.
- Interpretar las tablas de vecinos para documentar topologías de red en capa 2.
- Reconocer riesgos de seguridad asociados al envío de tramas de descubrimiento en puertos de acceso.

## Topología

```text
                  [ R1 (Router vIOS) ]
                   /                \\
           Gi0/0  /                  \\  Gi0/1
                 /                    \\
        [ SW1 (Switch 1) ] ===== [ SW2 (Switch 2) ]
                      Gi0/1        Gi0/1
```

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP |
|---|---|---|
| R1 | Gi0/0 | 10.0.1.1/24 |
| R1 | Gi0/1 | 10.0.2.1/24 |
| SW1 | SVI VLAN 1 | 10.0.1.2/24 |
| SW2 | SVI VLAN 1 | 10.0.2.2/24 |

## Tareas

### Tarea 1 — Verificación y Ajuste de CDP
1. En R1 ejecuta: `show cdp neighbors` y observa los nombres de equipos remotos, interfaces locales, capacidades y plataforma.
2. Desactiva CDP en un puerto no utilizado o hacia el usuario con `no cdp enable`.

### Tarea 2 — Configuración de LLDP
1. En R1, SW1 y SW2 ejecuta en configuración global: `lldp run`.
2. En las interfaces conectadas valida que estén activados `lldp transmit` y `lldp receive`.

## Verificación

- `show cdp neighbors` en R1 mostrando SW1 y SW2.
- `show lldp neighbors` en SW1 y SW2 mostrando sus enlaces vecinos.
- `show lldp neighbors detail` para observar direcciones de gestión y capacidades anunciadas.

## Preguntas de repaso

1. ¿En qué capa del modelo OSI operan CDP y LLDP?
   *En la Capa 2 (Enlace de datos), lo que permite descubrir vecinos sin necesidad de que compartan subred IP.*
2. ¿Por qué se recomienda desactivar CDP y LLDP en puertos que conectan a endpoints de usuario o enlaces externos?
   *Por seguridad: estos protocolos anuncian modelo de equipo, versión de IOS, capacidades y direcciones IP a cualquier dispositivo conectado.*
3. ¿Cuál es el estándar IEEE de LLDP?
   *IEEE 802.1AB.*
""",
        "solution": """# Solución — Descubrimiento con CDP y LLDP

## R1

```text
enable
configure terminal
hostname R1
cdp run
lldp run
interface range GigabitEthernet0/0 - 1
 no shutdown
 cdp enable
 lldp transmit
 lldp receive
exit
end
copy running-config startup-config
```

## SW1

```text
enable
configure terminal
hostname SW1
cdp run
lldp run
interface range GigabitEthernet0/0 - 1
 switchport mode trunk
 switchport trunk encapsulation dot1q
 no shutdown
 cdp enable
 lldp transmit
 lldp receive
exit
end
copy running-config startup-config
```

## SW2

```text
enable
configure terminal
hostname SW2
cdp run
lldp run
interface range GigabitEthernet0/0 - 1
 switchport mode trunk
 switchport trunk encapsulation dot1q
 no shutdown
 cdp enable
 lldp transmit
 lldp receive
exit
end
copy running-config startup-config
```
"""
    }
]
