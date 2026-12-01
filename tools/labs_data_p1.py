# -*- coding: utf-8 -*-
"""
Datos de Laboratorios CCNA - Parte 1: Labs 02 al 14 (Módulos 1, 2 y 3)
"""

LABS_P1 = [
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
    }
]
