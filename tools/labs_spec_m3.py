# -*- coding: utf-8 -*-
"""
Especificación de laboratorios CCNA para Módulo 3 (Labs 09 al 14)
"""

LABS_M3 = [
    {
        "slug": "lab-09-rutas-estaticas",
        "order": 9,
        "module": "m03-conectividad-ip",
        "title": "Rutas estáticas, de siguiente salto y flotantes",
        "level": "Inicial",
        "duration": 45,
        "summary": "Configura rutas estáticas directamente conectadas, de siguiente salto y una ruta flotante de respaldo con distancia administrativa personalizada.",
        "examTopics": ["3.1", "3.2"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "R1", "template": "vios-l3", "x": -160, "y": 0},
            {"name": "R2", "template": "vios-l3", "x": 160, "y": 0},
            {"name": "PC1", "template": "vpcs", "x": -160, "y": 160},
            {"name": "PC2", "template": "vpcs", "x": 160, "y": 160},
        ],
        "links": [
            {"a": "R1", "aPort": 0, "b": "R2", "bPort": 0},
            {"a": "R1", "aPort": 1, "b": "R2", "bPort": 1},
            {"a": "R1", "aPort": 2, "b": "PC1", "bPort": 0},
            {"a": "R2", "aPort": 2, "b": "PC2", "bPort": 0},
        ],
        "addressing": [
            {"device": "R1", "interface": "Gi0/0", "ip": "10.0.12.1/30"},
            {"device": "R1", "interface": "Gi0/1", "ip": "10.0.21.1/30"},
            {"device": "R1", "interface": "Gi0/2", "ip": "192.168.1.1/24"},
            {"device": "R2", "interface": "Gi0/0", "ip": "10.0.12.2/30"},
            {"device": "R2", "interface": "Gi0/1", "ip": "10.0.21.2/30"},
            {"device": "R2", "interface": "Gi0/2", "ip": "192.168.2.1/24"},
            {"device": "PC1", "interface": "Ethernet0", "ip": "192.168.1.10/24", "gateway": "192.168.1.1"},
            {"device": "PC2", "interface": "Ethernet0", "ip": "192.168.2.10/24", "gateway": "192.168.2.1"},
        ],
        "tasks": [
            "Configurar direccionamiento en R1 y R2 en los enlaces principal (Gi0/0) y secundario (Gi0/1).",
            "Configurar ruta estática primaria en R1 hacia 192.168.2.0/24 a través de 10.0.12.2 (AD 1 por defecto).",
            "Configurar ruta estática flotante de respaldo en R1 hacia 192.168.2.0/24 a través de 10.0.21.2 con AD 10.",
            "Configurar las rutas estáticas correspondientes en R2 hacia la LAN de R1.",
            "Verificar que la ruta flotante no aparezca en la tabla de enrutamiento mientras el enlace principal esté activo.",
            "Apagar Gi0/0 en R1 y verificar que la ruta flotante (AD 10) se instale inmediatamente en la tabla.",
        ],
        "checks": [
            {"device": "R1", "command": "show ip route static", "contains": ["192.168.2.0/24", "10.0.12.2"], "points": 25},
            {"device": "R2", "command": "show ip route static", "contains": ["192.168.1.0/24", "10.0.12.1"], "points": 25},
        ],
        "guide": """# Rutas estáticas, de siguiente salto y flotantes

## Objetivos

- Diferenciar entre rutas estáticas estándar y rutas estáticas flotantes (Floating Static Routes).
- Manipular la Distancia Administrativa (AD) para lograr redundancia con failover automático.
- Analizar cómo la tabla de enrutamiento instala y retira rutas según el estado de la interfaz.

## Topología

```text
[PC1] --- (Gi0/2) [   R1   ] ======= Gi0/0 (Principal / AD 1) ======= [   R2   ] (Gi0/2) --- [PC2]
                           ======= Gi0/1 (Flotante / AD 10)  =======
```

## Direccionamiento

| Dispositivo | Interfaz | IP | Propósito |
|---|---|---|---|
| R1 | Gi0/0 | 10.0.12.1/30 | Enlace Primario |
| R1 | Gi0/1 | 10.0.21.1/30 | Enlace de Respaldo |
| R1 | Gi0/2 | 192.168.1.1/24 | LAN 1 Gateway |
| R2 | Gi0/0 | 10.0.12.2/30 | Enlace Primario |
| R2 | Gi0/1 | 10.0.21.2/30 | Enlace de Respaldo |
| R2 | Gi0/2 | 192.168.2.1/24 | LAN 2 Gateway |

## Tareas

### Tarea 1 — Configuración de R1
1. Asigna direccionamiento a Gi0/0, Gi0/1 y Gi0/2.
2. Configura la ruta primaria: `ip route 192.168.2.0 255.255.255.0 10.0.12.2`.
3. Configura la ruta flotante: `ip route 192.168.2.0 255.255.255.0 10.0.21.2 10`.

### Tarea 2 — Configuración de R2
1. Asigna direccionamiento en Gi0/0, Gi0/1 y Gi0/2.
2. Configura la ruta primaria: `ip route 192.168.1.0 255.255.255.0 10.0.12.1`.
3. Configura la ruta flotante: `ip route 192.168.1.0 255.255.255.0 10.0.21.1 10`.

### Tarea 3 — Prueba de Conmutación por Falla (Failover)
1. Comprueba conectividad con ping entre PC1 y PC2.
2. En R1 ejecuta: `interface Gi0/0` -> `shutdown`.
3. Ejecuta `show ip route static` y observa que la ruta con siguiente salto 10.0.21.2 y AD 10 entra en operación.
4. Vuelve a encender Gi0/0 (`no shutdown`) y comprueba que la ruta primaria prevalece nuevamente.

## Verificación

- `show ip route static` mostrando la ruta primaria activa.
- `show ip route 192.168.2.0` confirmando distancia administrativa 1.
- Ping continuo verificando la recuperación del enlace de respaldo.

## Preguntas de repaso

1. ¿Cuál es la Distancia Administrativa predeterminada de una ruta estática en Cisco IOS?
   *La distancia administrativa es 1.*
2. ¿Por qué una ruta estática flotante no se muestra en la tabla de enrutamiento mientras el enlace primario está activo?
   *Porque el router solo instala la ruta con la menor Distancia Administrativa hacia un mismo destino.*
3. ¿Qué ocurre si se apaga la interfaz de siguiente salto de una ruta estática?
   *El router detecta que la ruta no es recursable ni alcanzable y la remueve de la tabla de enrutamiento.*
""",
        "solution": """# Solución — Rutas estáticas y flotantes

## R1

```text
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 description Enlace Primario a R2
 ip address 10.0.12.1 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/1
 description Enlace Flotante a R2
 ip address 10.0.21.1 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/2
 description LAN 1
 ip address 192.168.1.1 255.255.255.0
 no shutdown
exit
ip route 192.168.2.0 255.255.255.0 10.0.12.2
ip route 192.168.2.0 255.255.255.0 10.0.21.2 10
end
copy running-config startup-config
```

## R2

```text
enable
configure terminal
hostname R2
interface GigabitEthernet0/0
 description Enlace Primario a R1
 ip address 10.0.12.2 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/1
 description Enlace Flotante a R1
 ip address 10.0.21.2 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/2
 description LAN 2
 ip address 192.168.2.1 255.255.255.0
 no shutdown
exit
ip route 192.168.1.0 255.255.255.0 10.0.12.1
ip route 192.168.1.0 255.255.255.0 10.0.21.1 10
end
copy running-config startup-config
```
"""
    },

    {
        "slug": "lab-10-ruta-por-defecto-isp",
        "order": 10,
        "module": "m03-conectividad-ip",
        "title": "Ruta por defecto hacia el ISP",
        "level": "Inicial",
        "duration": 40,
        "summary": "Configura una ruta por defecto (quad-zero) en el router de borde hacia el proveedor de servicios (ISP) y comprueba el gateway de último recurso.",
        "examTopics": ["3.1", "3.3"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "R1", "template": "vios-l3", "x": -140, "y": 0},
            {"name": "ISP", "template": "vios-l3", "x": 140, "y": 0},
            {"name": "PC1", "template": "vpcs", "x": -140, "y": 160},
        ],
        "links": [
            {"a": "R1", "aPort": 0, "b": "ISP", "bPort": 0},
            {"a": "R1", "aPort": 1, "b": "PC1", "bPort": 0},
        ],
        "addressing": [
            {"device": "R1", "interface": "Gi0/0", "ip": "203.0.113.2/30"},
            {"device": "R1", "interface": "Gi0/1", "ip": "192.168.1.1/24"},
            {"device": "ISP", "interface": "Gi0/0", "ip": "203.0.113.1/30"},
            {"device": "ISP", "interface": "Loopback0", "ip": "8.8.8.8/32"},
            {"device": "PC1", "interface": "Ethernet0", "ip": "192.168.1.10/24", "gateway": "192.168.1.1"},
        ],
        "tasks": [
            "Configurar direccionamiento IP en R1 e ISP según la tabla.",
            "Configurar una interfaz Loopback0 en el router ISP simulando un servidor público DNS (8.8.8.8/32).",
            "Configurar una ruta por defecto en R1 con destino 0.0.0.0/0 apuntando al siguiente salto del ISP (203.0.113.1).",
            "Configurar una ruta de retorno en el ISP hacia la red LAN interna 192.168.1.0/24.",
            "Verificar que R1 establezca el Gateway of last resort y hacer ping exitoso desde PC1 a 8.8.8.8.",
        ],
        "checks": [
            {"device": "R1", "command": "show ip route static", "contains": ["0.0.0.0/0", "203.0.113.1", "Gateway of last resort"], "points": 30},
            {"device": "ISP", "command": "show ip interface brief", "contains": ["Loopback0", "8.8.8.8", "up"], "points": 20},
        ],
        "guide": """# Ruta por defecto hacia el ISP

## Objetivos

- Configurar una ruta estática por defecto (*default route* 0.0.0.0/0) en Cisco IOS.
- Identificar el concepto de *Gateway of last resort*.
- Simular recursos de Internet mediante interfaces Loopback.
- Verificar el reenvío de tráfico no específico hacia el proveedor.

## Topología

```text
[PC1 (Cliente)] --- (Gi0/1) [ R1 (Router de Borde) ] (Gi0/0) === (Gi0/0) [ ISP ] --- (Lo0: 8.8.8.8/32)
```

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP | Máscara |
|---|---|---|---|
| R1 | Gi0/0 | 203.0.113.2 | 255.255.255.252 (/30) |
| R1 | Gi0/1 | 192.168.1.1 | 255.255.255.0 (/24) |
| ISP | Gi0/0 | 203.0.113.1 | 255.255.255.252 (/30) |
| ISP | Loopback0 | 8.8.8.8 | 255.255.255.255 (/32) |
| PC1 | Eth0 | 192.168.1.10 | 255.255.255.0 (/24) |

## Tareas

### Tarea 1 — Configuración del ISP
1. Configura Gi0/0 con 203.0.113.1/30.
2. Crea `interface Loopback0` con IP 8.8.8.8 255.255.255.255.
3. Agrega la ruta hacia la LAN del cliente: `ip route 192.168.1.0 255.255.255.0 203.0.113.2`.

### Tarea 2 — Configuración de R1
1. Configura Gi0/0 y Gi0/1 con sus IPs correspondientes.
2. Configura la ruta por defecto: `ip route 0.0.0.0 0.0.0.0 203.0.113.1`.

### Tarea 3 — Verificación
1. En R1 ejecuta: `show ip route` y confirma la línea: `Gateway of last resort is 203.0.113.1 to network 0.0.0.0`.
2. Desde PC1 haz ping a 8.8.8.8.

## Verificación

- `show ip route` en R1 confirmando la ruta `S* 0.0.0.0/0 [1/0] via 203.0.113.1`.
- `ping 8.8.8.8` desde PC1.

## Preguntas de repaso

1. ¿Qué representa la dirección de red 0.0.0.0 con máscara 0.0.0.0 en enrutamiento IPv4?
   *Representa cualquier destino IP no especificado en la tabla de enrutamiento.*
2. ¿Por qué se denomina "Gateway of last resort"?
   *Porque si un paquete no coincide con ninguna ruta más específica (/32, /24, /16, etc.), el router lo enviará obligatoriamente a este gateway antes de descartarlo.*
3. ¿Qué símbolo precede a la ruta por defecto en la salida de `show ip route` de Cisco IOS?
   *El asterisco (`*`), denotando que es una ruta candidata por defecto (ej. `S*`).*
""",
        "solution": """# Solución — Ruta por defecto hacia ISP

## R1

```text
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 description WAN hacia ISP
 ip address 203.0.113.2 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/1
 description LAN Interna
 ip address 192.168.1.1 255.255.255.0
 no shutdown
exit
ip route 0.0.0.0 0.0.0.0 203.0.113.1
end
copy running-config startup-config
```

## ISP

```text
enable
configure terminal
hostname ISP
interface GigabitEthernet0/0
 description Enlace hacia Cliente R1
 ip address 203.0.113.1 255.255.255.252
 no shutdown
exit
interface Loopback0
 description Servidor Publico DNS
 ip address 8.8.8.8 255.255.255.255
 no shutdown
exit
ip route 192.168.1.0 255.255.255.0 203.0.113.2
end
copy running-config startup-config
```
"""
    },

    {
        "slug": "lab-11-ospf-area-unica",
        "order": 11,
        "module": "m03-conectividad-ip",
        "title": "OSPFv2 de área única",
        "level": "Inicial",
        "duration": 50,
        "summary": "Implementa OSPFv2 de área 0 entre tres routers Cisco. Configura router-id manual, interfaces pasivas, métricas de costo y verifica la elección de DR/BDR.",
        "examTopics": ["3.4"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "R1", "template": "vios-l3", "x": -160, "y": 0},
            {"name": "R2", "template": "vios-l3", "x": 0, "y": -120},
            {"name": "R3", "template": "vios-l3", "x": 160, "y": 0},
        ],
        "links": [
            {"a": "R1", "aPort": 0, "b": "R2", "bPort": 0},
            {"a": "R2", "aPort": 1, "b": "R3", "bPort": 0},
            {"a": "R1", "aPort": 1, "b": "R3", "bPort": 1},
        ],
        "addressing": [
            {"device": "R1", "interface": "Gi0/0", "ip": "10.0.12.1/30"},
            {"device": "R1", "interface": "Gi0/1", "ip": "10.0.13.1/30"},
            {"device": "R1", "interface": "Loopback0", "ip": "192.168.1.1/24"},
            {"device": "R2", "interface": "Gi0/0", "ip": "10.0.12.2/30"},
            {"device": "R2", "interface": "Gi0/1", "ip": "10.0.23.1/30"},
            {"device": "R2", "interface": "Loopback0", "ip": "192.168.2.1/24"},
            {"device": "R3", "interface": "Gi0/0", "ip": "10.0.23.2/30"},
            {"device": "R3", "interface": "Gi0/1", "ip": "10.0.13.2/30"},
            {"device": "R3", "interface": "Loopback0", "ip": "192.168.3.1/24"},
        ],
        "tasks": [
            "Configurar direccionamiento IP en interfaces GigabitEthernet y Loopback0 de R1, R2 y R3.",
            "Habilitar el proceso OSPF 1 en cada router con Router-ID explícito (1.1.1.1, 2.2.2.2 y 3.3.3.3).",
            "Publicar las redes en el Área 0 utilizando comandos network con wildcard mask.",
            "Configurar Loopback0 como passive-interface en los tres routers.",
            "Ajustar el ancho de banda de referencia a 1000 Mbps (auto-cost reference-bandwidth 1000) de manera consistente.",
            "Verificar adyacencias OSPF con show ip ospf neighbor y tablas de enrutamiento con show ip route ospf.",
        ],
        "checks": [
            {"device": "R1", "command": "show ip ospf neighbor", "contains": ["2.2.2.2", "3.3.3.3", "FULL"], "points": 20},
            {"device": "R1", "command": "show ip route ospf", "contains": ["192.168.2.0/24", "192.168.3.0/24", "10.0.23.0/30"], "points": 15},
            {"device": "R2", "command": "show ip ospf neighbor", "contains": ["1.1.1.1", "3.3.3.3", "FULL"], "points": 15},
        ],
        "guide": """# OSPFv2 de área única

## Objetivos

- Configurar el protocolo de enrutamiento Open Shortest Path First (OSPFv2) para IPv4 en una topología de área única (Área 0 / Backbone).
- Configurar manualmente el Router-ID de OSPF.
- Proteger interfaces LAN usando `passive-interface`.
- Modificar el cálculo de costo con `auto-cost reference-bandwidth`.
- Interpretar los estados de adyacencia (Init, 2-Way, ExStart, Exchange, Loading, Full).

## Topología

```text
                  [ R2 (2.2.2.2) ]
                   /            \\
           Gi0/0  /              \\  Gi0/1
                 /                \\
       [ R1 (1.1.1.1) ] ======== [ R3 (3.3.3.3) ]
                     Gi0/1        Gi0/1
```

## Direccionamiento

| Router | Router-ID | Interfaz | IP | Área OSPF |
|---|---|---|---|---|
| R1 | 1.1.1.1 | Gi0/0 | 10.0.12.1/30 | Área 0 |
| R1 | 1.1.1.1 | Gi0/1 | 10.0.13.1/30 | Área 0 |
| R1 | 1.1.1.1 | Lo0 | 192.168.1.1/24 | Área 0 (Pasiva) |
| R2 | 2.2.2.2 | Gi0/0 | 10.0.12.2/30 | Área 0 |
| R2 | 2.2.2.2 | Gi0/1 | 10.0.23.1/30 | Área 0 |
| R2 | 2.2.2.2 | Lo0 | 192.168.2.1/24 | Área 0 (Pasiva) |
| R3 | 3.3.3.3 | Gi0/0 | 10.0.23.2/30 | Área 0 |
| R3 | 3.3.3.3 | Gi0/1 | 10.0.13.2/30 | Área 0 |
| R3 | 3.3.3.3 | Lo0 | 192.168.3.1/24 | Área 0 (Pasiva) |

## Tareas

### Tarea 1 — Configuración OSPF en R1
1. Habilita el proceso: `router ospf 1`.
2. Asigna el Router ID: `router-id 1.1.1.1`.
3. Ajusta el ancho de banda de referencia: `auto-cost reference-bandwidth 1000`.
4. Define la loopback como pasiva: `passive-interface Loopback0`.
5. Publica las redes con:
   - `network 10.0.12.0 0.0.0.3 area 0`
   - `network 10.0.13.0 0.0.0.3 area 0`
   - `network 192.168.1.0 0.0.0.255 area 0`

### Tarea 2 — Configuración en R2 y R3
1. Aplica la configuración equivalente en R2 (Router-ID 2.2.2.2) y R3 (Router-ID 3.3.3.3).

## Verificación

- `show ip ospf neighbor` en cada router: el estado final debe ser **FULL/BDR** o **FULL/DR** (o **FULL/DROTHER** si es multiacceso).
- `show ip route ospf` confirmando que todas las redes remotas y loopbacks son aprendidas vía OSPF (código `O`).

## Preguntas de repaso

1. ¿Cuál es el orden de prioridad para la selección del Router-ID en OSPF si no se configura explícitamente?
   *1. Comando manual `router-id` -> 2. La IP más alta en interfaces Loopback activas -> 3. La IP más alta en interfaces físicas activas.*
2. ¿Por qué es fundamental ejecutar `auto-cost reference-bandwidth` en todos los routers de la red?
   *Para evitar métricas idénticas entre enlaces de 100 Mbps (FastEthernet) y 1 Gbps / 10 Gbps (GigabitEthernet).*
3. ¿Qué función cumple el comando `passive-interface` en OSPF?
   *Anuncia la subred en los LSAs pero suprime el envío de paquetes OSPF Hello por esa interfaz, ahorrando CPU y aumentando la seguridad.*
""",
        "solution": """# Solución — OSPFv2 de área única

## R1

```text
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 ip address 10.0.12.1 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/1
 ip address 10.0.13.1 255.255.255.252
 no shutdown
exit
interface Loopback0
 ip address 192.168.1.1 255.255.255.0
 no shutdown
exit
router ospf 1
 router-id 1.1.1.1
 auto-cost reference-bandwidth 1000
 passive-interface Loopback0
 network 10.0.12.0 0.0.0.3 area 0
 network 10.0.13.0 0.0.0.3 area 0
 network 192.168.1.0 0.0.0.255 area 0
end
copy running-config startup-config
```

## R2

```text
enable
configure terminal
hostname R2
interface GigabitEthernet0/0
 ip address 10.0.12.2 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/1
 ip address 10.0.23.1 255.255.255.252
 no shutdown
exit
interface Loopback0
 ip address 192.168.2.1 255.255.255.0
 no shutdown
exit
router ospf 1
 router-id 2.2.2.2
 auto-cost reference-bandwidth 1000
 passive-interface Loopback0
 network 10.0.12.0 0.0.0.3 area 0
 network 10.0.23.0 0.0.0.3 area 0
 network 192.168.2.0 0.0.0.255 area 0
end
copy running-config startup-config
```

## R3

```text
enable
configure terminal
hostname R3
interface GigabitEthernet0/0
 ip address 10.0.23.2 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/1
 ip address 10.0.13.2 255.255.255.252
 no shutdown
exit
interface Loopback0
 ip address 192.168.3.1 255.255.255.0
 no shutdown
exit
router ospf 1
 router-id 3.3.3.3
 auto-cost reference-bandwidth 1000
 passive-interface Loopback0
 network 10.0.23.0 0.0.0.3 area 0
 network 10.0.13.0 0.0.0.3 area 0
 network 192.168.3.0 0.0.0.255 area 0
end
copy running-config startup-config
```
"""
    },

    {
        "slug": "lab-12-ospf-multiarea",
        "order": 12,
        "module": "m03-conectividad-ip",
        "title": "OSPF multiárea (ABR y rutas inter-área)",
        "level": "Avanzado",
        "duration": 55,
        "summary": "Configura una arquitectura OSPF jerárquica con Área 0 y Área 10. Configura un Area Border Router (ABR) y verifica la generación de rutas O IA.",
        "examTopics": ["3.4"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "R1", "template": "vios-l3", "x": -160, "y": 0},
            {"name": "R2-ABR", "template": "vios-l3", "x": 0, "y": 0},
            {"name": "R3", "template": "vios-l3", "x": 160, "y": 0},
        ],
        "links": [
            {"a": "R1", "aPort": 0, "b": "R2-ABR", "bPort": 0},
            {"a": "R2-ABR", "aPort": 1, "b": "R3", "bPort": 0},
        ],
        "addressing": [
            {"device": "R1", "interface": "Gi0/0", "ip": "10.0.1.1/30"},
            {"device": "R1", "interface": "Loopback0", "ip": "172.16.1.1/24"},
            {"device": "R2-ABR", "interface": "Gi0/0", "ip": "10.0.1.2/30"},
            {"device": "R2-ABR", "interface": "Gi0/1", "ip": "10.0.2.1/30"},
            {"device": "R2-ABR", "interface": "Loopback0", "ip": "172.16.2.1/24"},
            {"device": "R3", "interface": "Gi0/0", "ip": "10.0.2.2/30"},
            {"device": "R3", "interface": "Loopback0", "ip": "172.16.3.1/24"},
        ],
        "tasks": [
            "Configurar direccionamiento IP en interfaces físicas y Loopback.",
            "Configurar R1 íntegramente en el Área 0 (Backbone).",
            "Configurar R2-ABR con Gi0/0 y Loopback0 en Área 0, y Gi0/1 en Área 10 (convirtiéndose en ABR).",
            "Configurar R3 íntegramente en el Área 10.",
            "Verificar la base de datos de OSPF (show ip ospf database) en R2-ABR analizando los LSA Tipo 1 (Router) y Tipo 3 (Summary).",
            "Verificar que R1 y R3 aprendan las redes de la otra área como rutas O IA (Inter-Area).",
        ],
        "checks": [
            {"device": "R2-ABR", "command": "show ip ospf", "contains": ["It is an area border router"], "points": 20},
            {"device": "R1", "command": "show ip route ospf", "contains": ["O IA", "172.16.3.0/24"], "points": 15},
            {"device": "R3", "command": "show ip route ospf", "contains": ["O IA", "172.16.1.0/24"], "points": 15},
        ],
        "guide": """# OSPF multiárea (ABR y rutas inter-área)

## Objetivos

- Diseñar una jerarquía OSPF de dos niveles con Área de Backbone (Área 0) y Área Estándar (Área 10).
- Configurar un Area Border Router (ABR) que interconecta ambas áreas.
- Interpretar la tabla de enrutamiento con rutas intra-área (`O`) y rutas inter-área (`O IA`).
- Examinar la base de datos de estado de enlace (LSDB) y los tipos de LSA 1, 2 y 3.

## Topología

```text
[ R1 (Área 0) ] === Gi0/0 (10.0.1.0/30) === [ R2-ABR ] === Gi0/1 (10.0.2.0/30) === [ R3 (Área 10) ]
  (Área 0)                                 (Área 0 / Área 10)                        (Área 10)
```

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP | Área OSPF |
|---|---|---|---|
| R1 | Gi0/0 | 10.0.1.1/30 | Área 0 |
| R1 | Lo0 | 172.16.1.1/24 | Área 0 |
| R2-ABR | Gi0/0 | 10.0.1.2/30 | Área 0 |
| R2-ABR | Lo0 | 172.16.2.1/24 | Área 0 |
| R2-ABR | Gi0/1 | 10.0.2.1/30 | Área 10 |
| R3 | Gi0/0 | 10.0.2.2/30 | Área 10 |
| R3 | Lo0 | 172.16.3.1/24 | Área 10 |

## Tareas

### Tarea 1 — Configuración de R1 (Área 0)
1. Router OSPF 1 con router-id 1.1.1.1.
2. Publica 10.0.1.0/30 y 172.16.1.0/24 en `area 0`.

### Tarea 2 — Configuración de R2-ABR
1. Router OSPF 1 con router-id 2.2.2.2.
2. Publica 10.0.1.0/30 y 172.16.2.0/24 en `area 0`.
3. Publica 10.0.2.0/30 en `area 10`.

### Tarea 3 — Configuración de R3 (Área 10)
1. Router OSPF 1 con router-id 3.3.3.3.
2. Publica 10.0.2.0/30 y 172.16.3.0/24 en `area 10`.

## Verificación

- En R2-ABR ejecuta `show ip ospf` y valida el mensaje: *"It is an area border router"*.
- En R1 ejecuta `show ip route ospf` y confirma que 172.16.3.0/24 aparece con el tag **O IA**.
- Ping desde R1 a 172.16.3.1 (Loopback de R3).

## Preguntas de repaso

1. ¿Qué es un ABR en OSPF?
   *Un router que tiene interfaces activas en al menos dos áreas distintas, una de las cuales obligatoriamente debe ser el Área 0.*
2. ¿Qué LSA se encarga de transportar la información de rutas entre áreas diferentes en OSPF?
   *El LSA Tipo 3 (Summary LSA), generado y propagado por los ABRs.*
3. ¿Por qué el diseño multiárea reduce el uso de memoria y CPU en los routers de una red de gran escala?
   *Porque los cambios de topología dentro de un área no provocan la reejecución completa del algoritmo SPF (Dijkstra) en las otras áreas.*
""",
        "solution": """# Solución — OSPF multiárea

## R1

```text
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 ip address 10.0.1.1 255.255.255.252
 no shutdown
exit
interface Loopback0
 ip address 172.16.1.1 255.255.255.0
 no shutdown
exit
router ospf 1
 router-id 1.1.1.1
 passive-interface Loopback0
 network 10.0.1.0 0.0.0.3 area 0
 network 172.16.1.0 0.0.0.255 area 0
end
copy running-config startup-config
```

## R2-ABR

```text
enable
configure terminal
hostname R2-ABR
interface GigabitEthernet0/0
 description Enlace hacia Area 0
 ip address 10.0.1.2 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/1
 description Enlace hacia Area 10
 ip address 10.0.2.1 255.255.255.252
 no shutdown
exit
interface Loopback0
 ip address 172.16.2.1 255.255.255.0
 no shutdown
exit
router ospf 1
 router-id 2.2.2.2
 passive-interface Loopback0
 network 10.0.1.0 0.0.0.3 area 0
 network 172.16.2.0 0.0.0.255 area 0
 network 10.0.2.0 0.0.0.3 area 10
end
copy running-config startup-config
```

## R3

```text
enable
configure terminal
hostname R3
interface GigabitEthernet0/0
 description Enlace hacia Area 10
 ip address 10.0.2.2 255.255.255.252
 no shutdown
exit
interface Loopback0
 ip address 172.16.3.1 255.255.255.0
 no shutdown
exit
router ospf 1
 router-id 3.3.3.3
 passive-interface Loopback0
 network 10.0.2.0 0.0.0.3 area 10
 network 172.16.3.0 0.0.0.255 area 10
end
copy running-config startup-config
```
"""
    },

    {
        "slug": "lab-13-ospfv3-ipv6",
        "order": 13,
        "module": "m03-conectividad-ip",
        "title": "OSPFv3 (OSPF para IPv6) de área única",
        "level": "Intermedio",
        "duration": 45,
        "summary": "Configura OSPFv3 en Cisco IOS habilitando el protocolo directamente en las interfaces para enrutar direcciones IPv6.",
        "examTopics": ["3.4"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "R1", "template": "vios-l3", "x": -160, "y": 0},
            {"name": "R2", "template": "vios-l3", "x": 160, "y": 0},
        ],
        "links": [
            {"a": "R1", "aPort": 0, "b": "R2", "bPort": 0},
        ],
        "addressing": [
            {"device": "R1", "interface": "Gi0/0", "ip": "2001:db8:acad:12::1/64"},
            {"device": "R1", "interface": "Loopback0", "ip": "2001:db8:acad:1::1/64"},
            {"device": "R2", "interface": "Gi0/0", "ip": "2001:db8:acad:12::2/64"},
            {"device": "R2", "interface": "Loopback0", "ip": "2001:db8:acad:2::1/64"},
        ],
        "tasks": [
            "Habilitar el enrutamiento IPv6 con ipv6 unicast-routing en R1 y R2.",
            "Configurar direcciones IPv6 GUA y Link-Local fijas en Gi0/0 y Loopback0.",
            "Crear el proceso OSPFv3 con router-id manual de formato IPv4 (1.1.1.1 y 2.2.2.2).",
            "Habilitar OSPFv3 directamente en las interfaces con ipv6 ospf 1 area 0.",
            "Verificar la adyacencia de vecinos con show ipv6 ospf neighbor y la tabla de rutas con show ipv6 route ospf.",
        ],
        "checks": [
            {"device": "R1", "command": "show ipv6 ospf neighbor", "contains": ["2.2.2.2", "FULL"], "points": 25},
            {"device": "R1", "command": "show ipv6 route ospf", "contains": ["2001:DB8:ACAD:2::/64"], "points": 25},
        ],
        "guide": """# OSPFv3 (OSPF para IPv6) de área única

## Objetivos

- Comprender las diferencias fundamentales entre OSPFv2 (IPv4) y OSPFv3 (RFC 5340).
- Configurar OSPFv3 mediante la activación directa a nivel de interfaz.
- Asignar un Router-ID de 32 bits obligatorio en IPv6.
- Interpretar cómo OSPFv3 utiliza direcciones Link-Local como siguiente salto.

## Topología

```text
(Lo0: 2001:db8:acad:1::1/64) [ R1 ] === Gi0/0 (2001:db8:acad:12::/64) === [ R2 ] (Lo0: 2001:db8:acad:2::1/64)
```

## Direccionamiento

| Router | Interfaz | GUA IPv6 | Link-Local |
|---|---|---|---|
| R1 | Gi0/0 | 2001:db8:acad:12::1/64 | fe80::1 |
| R1 | Lo0 | 2001:db8:acad:1::1/64 | fe80::1 |
| R2 | Gi0/0 | 2001:db8:acad:12::2/64 | fe80::2 |
| R2 | Lo0 | 2001:db8:acad:2::1/64 | fe80::2 |

## Tareas

### Tarea 1 — Configuración de R1
1. Activa `ipv6 unicast-routing`.
2. Configura Gi0/0 y Lo0 con sus direcciones IPv6 y `fe80::1 link-local`.
3. Inicia el proceso: `ipv6 router ospf 1`:
   - `router-id 1.1.1.1`
4. En `interface Gi0/0` ingresa: `ipv6 ospf 1 area 0`.
5. En `interface Loopback0` ingresa: `ipv6 ospf 1 area 0` y márcala como pasiva si lo deseas.

### Tarea 2 — Configuración de R2
1. Repite los pasos en R2 asignando router-id 2.2.2.2 y habilitando OSPFv3 en Gi0/0 y Lo0 en área 0.

## Verificación

- `show ipv6 ospf neighbor` confirmando estado FULL con router-id 2.2.2.2.
- `show ipv6 route ospf` validando que la red de Loopback de R2 es alcanzable a través del link-local `fe80::2`.

## Preguntas de repaso

1. ¿Por qué OSPFv3 requiere un Router-ID en formato de 32 bits (IPv4) incluso si no se configura IPv4 en la red?
   *Porque el encabezado de los paquetes OSPFv3 mantiene el campo Router ID de 32 bits para compatibilidad del algoritmo SPF.*
2. ¿Cómo se publican redes en OSPFv3 a diferencia de OSPFv2?
   *En OSPFv3 se habilita directamente dentro de la interfaz (`ipv6 ospf <proceso> area <área>`) en lugar de usar comandos `network` en el proceso.*
3. ¿Qué dirección IPv6 se utiliza como next-hop en las rutas aprendidas por OSPFv3?
   *La dirección Link-Local (FE80::) del router vecino que envió el anuncio.*
""",
        "solution": """# Solución — OSPFv3 para IPv6

## R1

```text
enable
configure terminal
hostname R1
ipv6 unicast-routing
interface GigabitEthernet0/0
 ipv6 address 2001:db8:acad:12::1/64
 ipv6 address fe80::1 link-local
 ipv6 ospf 1 area 0
 no shutdown
exit
interface Loopback0
 ipv6 address 2001:db8:acad:1::1/64
 ipv6 address fe80::1 link-local
 ipv6 ospf 1 area 0
 no shutdown
exit
ipv6 router ospf 1
 router-id 1.1.1.1
 passive-interface Loopback0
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
 ipv6 address 2001:db8:acad:12::2/64
 ipv6 address fe80::2 link-local
 ipv6 ospf 1 area 0
 no shutdown
exit
interface Loopback0
 ipv6 address 2001:db8:acad:2::1/64
 ipv6 address fe80::2 link-local
 ipv6 ospf 1 area 0
 no shutdown
exit
ipv6 router ospf 1
 router-id 2.2.2.2
 passive-interface Loopback0
end
copy running-config startup-config
```
"""
    },

    {
        "slug": "lab-14-hsrp-gateway-redundante",
        "order": 14,
        "module": "m03-conectividad-ip",
        "title": "HSRP: Gateway redundante de primer salto",
        "level": "Intermedio",
        "duration": 50,
        "summary": "Configura Hot Standby Router Protocol (HSRPv2) entre dos routers con IP virtual compartida, prioridades y preemption para proveer alta disponibilidad al host.",
        "examTopics": ["3.5"],
        "credentials": {"enable": "class", "line": "cisco"},
        "devices": [
            {"name": "R1", "template": "vios-l3", "x": -160, "y": -100},
            {"name": "R2", "template": "vios-l3", "x": 160, "y": -100},
            {"name": "SW1", "template": "vios-l2", "x": 0, "y": 40},
            {"name": "PC1", "template": "vpcs", "x": 0, "y": 180},
        ],
        "links": [
            {"a": "R1", "aPort": 0, "b": "SW1", "bPort": 0},
            {"a": "R2", "aPort": 0, "b": "SW1", "bPort": 1},
            {"a": "SW1", "aPort": 2, "b": "PC1", "bPort": 0},
        ],
        "addressing": [
            {"device": "R1", "interface": "Gi0/0", "ip": "192.168.1.2/24"},
            {"device": "R2", "interface": "Gi0/0", "ip": "192.168.1.3/24"},
            {"device": "HSRP-VIP", "interface": "Virtual", "ip": "192.168.1.1/24"},
            {"device": "PC1", "interface": "Ethernet0", "ip": "192.168.1.100/24", "gateway": "192.168.1.1"},
        ],
        "tasks": [
            "Configurar direccionamiento IP real en Gi0/0 de R1 (192.168.1.2) y R2 (192.168.1.3).",
            "Configurar HSRP versión 2 en R1 y R2 en el grupo 1 con la IP virtual 192.168.1.1.",
            "Configurar a R1 como router Activo aumentando su prioridad a 110 y habilitando standby 1 preempt.",
            "Dejar a R2 con la prioridad por defecto (100) para actuar como router Standby.",
            "Verificar el estado de HSRP con show standby brief y comprobar que PC1 apunta a la IP virtual 192.168.1.1 como default gateway.",
            "Simular una caída apagando Gi0/0 en R1 y comprobar que R2 asume inmediatamente el rol Activo.",
        ],
        "checks": [
            {"device": "R1", "command": "show standby brief", "contains": ["Gi0/0", "1", "110", "P", "Active", "192.168.1.1"], "points": 30},
            {"device": "R2", "command": "show standby brief", "contains": ["Gi0/0", "1", "100", "Standby", "192.168.1.1"], "points": 20},
        ],
        "guide": """# HSRP: Gateway redundante de primer salto

## Objetivos

- Comprender los protocolos de redundancia de primer salto (FHRP).
- Configurar HSRP versión 2 (Hot Standby Router Protocol - Cisco).
- Manipular la prioridad HSRP y el parámetro `preempt`.
- Reconocer la dirección MAC virtual utilizada por HSRPv2 (`0000.0C9F.Fxxx`).
- Comprobar la tolerancia a fallos transparente para los hosts finales.

## Topología

```text
       [ R1 (HSRP Active - Prio 110) ]     [ R2 (HSRP Standby - Prio 100) ]
                    \\                         /
              Gi0/0  \\                       /  Gi0/0
                      [   SW1 (Switch LAN)   ]
                                     |
                                  [ PC1 ] (Gateway Virtual: 192.168.1.1)
```

## Direccionamiento

| Dispositivo | Interfaz | IP Física | IP Virtual HSRP | Prioridad HSRP | Rol |
|---|---|---|---|---|---|
| R1 | Gi0/0 | 192.168.1.2/24 | 192.168.1.1 | 110 (Preempt) | Active |
| R2 | Gi0/0 | 192.168.1.3/24 | 192.168.1.1 | 100 (Default) | Standby |
| PC1 | Eth0 | 192.168.1.100/24 | — | — | Default GW: 192.168.1.1 |

## Tareas

### Tarea 1 — Configuración de R1
1. Configura Gi0/0 con IP 192.168.1.2 255.255.255.0.
2. Ingresa a la interfaz y habilita HSRP versión 2: `standby version 2`.
3. Asigna la IP virtual del grupo 1: `standby 1 ip 192.168.1.1`.
4. Eleva la prioridad: `standby 1 priority 110`.
5. Habilita apropiación de rol: `standby 1 preempt`.

### Tarea 2 — Configuración de R2
1. Configura Gi0/0 con IP 192.168.1.3 255.255.255.0.
2. `standby version 2`
3. `standby 1 ip 192.168.1.1`
4. Mantén la prioridad por defecto 100.

### Tarea 3 — Verificación y Prueba de Conmutación
1. En PC1: `ip 192.168.1.100/24 192.168.1.1`.
2. Haz ping a 192.168.1.1 desde PC1.
3. En R1 ejecuta: `interface Gi0/0` -> `shutdown`.
4. En R2 observa cómo pasa de Standby a Active con `show standby brief`.
5. Restablece R1 con `no shutdown` y observa cómo recupera el rol activo gracias a `preempt`.

## Verificación

- `show standby brief` en ambos routers mostrando claramente Active y Standby.
- `show standby` observando la MAC virtual generada `0000.0c9f.f001`.

## Preguntas de repaso

1. ¿Cuál es el propósito del comando `standby preempt` en HSRP?
   *Permite que un router con mayor prioridad recupere inmediatamente el rol de router Activo cuando vuelve a estar en línea.*
2. ¿Cuál es el formato de la dirección MAC virtual para HSRP versión 1 vs versión 2?
   *HSRPv1: 0000.0C07.ACxx (donde xx es el número de grupo en hex).*
   *HSRPv2: 0000.0C9F.Fxxx (soporta grupos de 0 a 4095).*
3. ¿Cuáles son otros protocolos FHRP estándares alternativos a HSRP?
   *VRRP (Virtual Router Redundancy Protocol - IEEE estándar) y GLBP (Gateway Load Balancing Protocol - Cisco con balanceo de carga activo).*
""",
        "solution": """# Solución — HSRP Gateway Redundante

## R1

```text
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 ip address 192.168.1.2 255.255.255.0
 standby version 2
 standby 1 ip 192.168.1.1
 standby 1 priority 110
 standby 1 preempt
 no shutdown
end
copy running-config startup-config
```

## R2

```text
enable
configure terminal
hostname R2
interface GigabitEthernet0/0
 ip address 192.168.1.3 255.255.255.0
 standby version 2
 standby 1 ip 192.168.1.1
 no shutdown
end
copy running-config startup-config
```
"""
    }
]
