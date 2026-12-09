---
title: "CCNA 02 · Manual Maestro de Subnetting IPv4, VLSM, Wildcard e IPv6"
order: 6
category: "Cisco CCNA"
description: "Guía definitiva de direccionamiento IP para certificación: potencias de 2, tabla rápida /24–/32, VLSM paso a paso, sumarización CIDR, Wildcard y direccionamiento IPv6/EUI-64."
readTimeMinutes: 45
---

# Manual Maestro: Subnetting IPv4, VLSM, Wildcard e IPv6

## 1. Propósito Operativo y Relevancia en Ingeniería de Redes

El diseño del plan de direccionamiento es la decisión arquitectónica más difícil de corregir una vez desplegada una red en producción. Un esquema mal dimensionado genera agotamiento prematuro de direcciones en VLANs de usuarios, desperdicio masivo de espacio público IPv4, imposibilidad de aplicar sumarización jerárquica en el núcleo OSPF/BGP (inflando las tablas RIB/FIB) y conflictos de solapamiento al interconectar sucursales o fusionar empresas. Asimismo, el dominio del cálculo binario y hexadecimal sin calculadora es requisito indispensable tanto en **CCNA 200-301** como en **CCNP ENCOR** y en operaciones cotidianas de ingeniería NOC.

Este manual desarrolla el método mental determinista para resolver cualquier subred en segundos, la construcción paso a paso de árboles **VLSM (Variable Length Subnet Masking)**, la optimización mediante **sumarización CIDR**, el álgebra exacta de **máscaras Wildcard** para ACLs y protocolos IGP, y la arquitectura completa de **IPv6** con compresión RFC 5952, NDP y cálculo **EUI-64**.

---

## 2. Arquitectura Jerárquica: Árbol VLSM e IPv6 Global Unicast

El diseño de direccionamiento moderno abandona las antiguas clases rígidas A, B y C (*Classful*) en favor de **CIDR (Classless Inter-Domain Routing, RFC 4632)**, donde las fronteras de red se ajustan bit a bit según la densidad real de cada segmento.

![Árbol de diseño VLSM IPv4 sobre 192.168.10.0/24 y anatomía Global Unicast IPv6](/illustrations/manuals/ccna-02-subnetting-vlsm-ipv6.svg)

### Mecánica del Árbol Binario VLSM vs Anatomía IPv6
En **IPv4**, un bloque padre como `192.168.10.0/24` (256 direcciones) puede visualizarse como un árbol binario estricto: cada bit adicional en el prefijo divide el espacio disponible exactamente en dos mitades contiguas (dos `/25` de 128 IPs, cuatro `/26` de 64 IPs, ocho `/27` de 32 IPs, y así sucesivamente). Un principio fundamental para evitar fragmentación y solapamientos es respetar los **límites de alineación binaria (*Natural Boundaries*)**: un bloque `/26` solo puede comenzar en múltiplos de `64` (`0, 64, 128, 192`), nunca en `.32` ni en `.96`.

En **IPv6**, la dirección crece a **128 bits** (340 sextillones de direcciones), eliminando la necesidad de ahorrar direcciones a costa de máscaras complejas. Una dirección **Global Unicast (GUA)** estándar sigue la estructura jerárquica `48 + 16 + 64`:
- **Global Routing Prefix (48 bits):** Asignado por el RIR/ISP al cliente empresarial (por ejemplo, `2001:0db8:00aa::/48`).
- **Subnet ID (16 bits):** Controlado íntegramente por el arquitecto de la red para crear hasta **65,536 subredes `/64`** independientes (`0000` hasta `ffff`).
- **Interface ID (64 bits):** Identificador único del host dentro del enlace, generado automáticamente mediante **SLAAC (EUI-64 o RFC 7217 Privacy Extensions)**, DHCPv6 o asignación manual.

---

## 3. Potencias de 2 y Tabla Maestra de Prefijos CIDR

Memorizar las primeras diez potencias de 2 ($2^1 = 2, 2^2 = 4, 2^3 = 8, 2^4 = 16, 2^5 = 32, 2^6 = 64, 2^7 = 128, 2^8 = 256, 2^9 = 512, 2^{10} = 1024$) y aplicar el concepto de **Salto o Tamaño de Bloque (*Block Size* $= 256 - \text{Octeto de Máscara}$)** permite calcular subredes de forma instantánea.

| Prefijo | Máscara Decimal | Salto (*Block Size*) | Total IPs | Hosts Utilizables ($2^h - 2$) | Máscara Wildcard | Uso Típico en Producción |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/24` | `255.255.255.0` | `256` (4º octeto) | `256` | `254` | `0.0.0.255` | VLAN estándar de usuarios / campus |
| `/25` | `255.255.255.128` | `128` | `128` | `126` | `0.0.0.127` | División equitativa de un `/24` |
| `/26` | `255.255.255.192` | `64` | `64` | `62` | `0.0.0.63` | Departamento mediano o piso |
| `/27` | `255.255.255.224` | `32` | `32` | `30` | `0.0.0.31` | Pequeña oficina / Red de gestión OOB |
| `/28` | `255.255.255.240` | `16` | `16` | `14` | `0.0.0.15` | DMZ de servicios / Clúster pequeño |
| `/29` | `255.255.255.248` | `8` | `8` | `6` | `0.0.0.7` | Segmento de tránsito entre firewalls / HSRP |
| `/30` | `255.255.255.252` | `4` | `4` | `2` | `0.0.0.3` | Enlace WAN punto a punto clásico |
| `/31` | `255.255.255.254` | `2` | `2` | `2` (RFC 3021) | `0.0.0.1` | Enlace P2P router-a-router sin broadcast |
| `/32` | `255.255.255.255` | `1` | `1` | `1` (Host/Loopback) | `0.0.0.0` | Interfaz Loopback (`Router-ID`) o ruta de host |

### Extensión Rápida al 3º Octeto (`/16` a `/23`)
Cuando el prefijo está entre `/17` y `/23`, el **octeto interesante** pasa a ser el **3º octeto** y el 4º octeto permanece en `.0` para las direcciones de red y `.255` para el broadcast:
- `/23` (`255.255.254.0`) → Salto de `2` en 3º octeto (`510` hosts utilizables).
- `/22` (`255.255.252.0`) → Salto de `4` en 3º octeto (`1,022` hosts utilizables).
- `/21` (`255.255.248.0`) → Salto de `8` en 3º octeto (`2,046` hosts utilizables).
- `/20` (`255.255.240.0`) → Salto de `16` en 3º octeto (`4,094` hosts utilizables).

### Método en 15 Segundos para Ubicar Cualquier IP en su Subred
**Problema tipo:** Dada la dirección `172.16.45.140/26`, determina Red, Primer Host, Último Host y Broadcast:

```text
1. Identifica el octeto interesante: /26 cae en el 4º octeto (máscara .192).
2. Calcula el Block Size: 256 - 192 = 64.
3. Enumera múltiplos de 64 hasta rodear 140: 0, 64, 128, 192...
4. El valor 140 cae dentro del bloque que inicia en 128 y termina antes de 192:
   - Dirección de Red : 172.16.45.128/26
   - Primer Host      : 172.16.45.129  (Red + 1)
   - Último Host      : 172.16.45.190  (Broadcast - 1)
   - Broadcast        : 172.16.45.191  (Siguiente red 192 menos 1)
```

Si la dirección fuera `10.50.19.200/22`, el octeto interesante es el **3º** (`256 - 252 = 4`), múltiplos `0, 4, 8, 12, 16, 20`: `19` cae entre `16` y `20`, por lo que la red es `10.50.16.0/22`, el rango utilizable va de `10.50.16.1` a `10.50.19.254`, y el broadcast es `10.50.19.255`.

---

## 4. Deep-Dive: VLSM, Sumarización CIDR y Máscaras Wildcard

### Diseño VLSM Sin Solapamientos
La regla inquebrantable de VLSM es **ordenar siempre las subredes requeridas de mayor a menor número de hosts** antes de asignar direcciones. Si asignas primero una subred `/30` en `.0` y luego necesitas un `/26` (salto 64), dejarías un hueco inutilizable de 60 direcciones o violarías la alineación binaria.

**Escenario completo resuelto:** Partiendo del bloque `192.168.50.0/24`, diseña el esquema para:
- **Ingeniería:** 55 hosts → requiere bloque de 64 (`/26`, 62 utilizables).
- **Ventas:** 25 hosts → requiere bloque de 32 (`/27`, 30 utilizables).
- **TI / Gestión:** 10 hosts → requiere bloque de 16 (`/28`, 14 utilizables).
- **Enlace WAN R1–R2:** 2 hosts → requiere bloque de 4 (`/30`, 2 utilizables).

```text
1) Ingeniería (55 hosts -> /26, salto 64):
   Red: 192.168.50.0/26    | Rango usable: .1   – .62  | Broadcast: .63

2) Ventas (25 hosts -> /27, salto 32):
   Red: 192.168.50.64/27   | Rango usable: .65  – .94  | Broadcast: .95

3) TI / Gestión (10 hosts -> /28, salto 16):
   Red: 192.168.50.96/28   | Rango usable: .97  – .110 | Broadcast: .111

4) Enlace WAN R1-R2 (2 hosts -> /30, salto 4):
   Red: 192.168.50.112/30  | Rango usable: .113 – .114 | Broadcast: .115

Espacio libre contiguo disponible para crecimiento futuro:
- 192.168.50.116/30 (4 IPs)
- 192.168.50.120/29 (8 IPs)
- 192.168.50.128/25 (128 IPs intactas para futura expansión masiva)
```

### Sumarización de Rutas (Route Summarization / Supernetting)
Sumarizar múltiples subredes contiguas en un único prefijo agregado reduce drásticamente el tamaño de la tabla de rutas y aísla los *flaps* de enlaces locales frente al núcleo de la red. Para calcular la ruta resumen exacta, se convierten las redes a binario y se cuentan los bits idénticos de izquierda a derecha:

```text
Subredes a sumarizar: 10.10.4.0/24, 10.10.5.0/24, 10.10.6.0/24, 10.10.7.0/24

10.10.000001|00.0  (.4)
10.10.000001|01.0  (.5)
10.10.000001|10.0  (.6)
10.10.000001|11.0  (.7)
--------------+---------
Coinciden: 8 + 8 + 6 = 22 bits fijos
Ruta sumarizada exacta: 10.10.4.0/22 (Máscara 255.255.252.0)
```

**Condición matemática de validez:** Un bloque sumarizado válido de tamaño $2^k$ subredes `/24` debe comenzar siempre en un múltiplo exacto de $2^k$ (en el ejemplo, 4 subredes comienzan en `.4`, múltiplo de 4). Intentar sumarizar `.5, .6, .7, .8` en un `/22` sería incorrecto porque `.4` queda fuera y `.8` pertenece al siguiente bloque `/22`.

### Álgebra de Máscaras Wildcard (`255.255.255.255 - Máscara`)
En Cisco IOS, OSPF, EIGRP y las Access Control Lists utilizan **máscaras Wildcard**, donde el bit `0` significa *"este bit debe coincidir exactamente"* y el bit `1` significa *"ignora este bit (*don't care*)"*. Además de representar subredes contiguas, las Wildcard permiten coincidencias no contiguas (imposibles con máscaras de subred tradicionales), como seleccionar únicamente todas las subredes pares o los hosts `.1` de cada sucursal.

```cisco
! 1. Coincidir exactamente con la ruta sumarizada 10.10.4.0/22 en ACL y OSPF
access-list 10 permit 10.10.4.0 0.0.3.255
router ospf 1
 network 10.10.4.0 0.0.3.255 area 10

! 2. Coincidir únicamente con un host específico (0.0.0.0)
access-list 10 permit host 192.168.50.10

! 3. Truco avanzado: coincidir con todas las IPs IMPARES de 192.168.50.0/24
! El último bit debe ser 1 (wildcard bit 0 en posición 1), los otros 7 bits del 4º octeto se ignoran (254)
access-list 20 permit 192.168.50.1 0.0.0.254
```

---

## 5. Direccionamiento IPv6: Compresión RFC 5952, Tipos de Dirección y EUI-64

IPv6 (RFC 8200) resuelve el agotamiento IPv4 mediante direcciones de **128 bits** agrupadas en **8 hextetos** de 4 dígitos hexadecimales separados por `:`. Además, elimina el concepto de **Broadcast**, reemplazándolo por direcciones **Multicast** altamente específicas y por el protocolo **NDP (Neighbor Discovery Protocol, ICMPv6)** que absorbe las funciones de ARP, descubrimiento de routers (RS/RA) y detección de direcciones duplicadas (**DAD**).

### Reglas Estrictas de Compresión (RFC 5952)
1. **Suprimir ceros a la izquierda** dentro de cada hexteto (`0db8` → `db8`, `0000` → `0`, `0050` → `50`). Nunca se eliminan ceros a la derecha (`0500` permanece `500`).
2. **Reemplazar la cadena continua más larga de ceros (`0:0:...`) por `::`**. Este símbolo solo puede aparecer **una única vez** en toda la dirección; si hay dos secuencias de igual longitud, se comprime la de la izquierda.

```text
Dirección completa  : 2001:0db8:0000:0000:0001:0000:0000:0050
Paso 1 (ceros izq.) : 2001:db8:0:0:1:0:0:50
Paso 2 (compresión) : 2001:db8::1:0:0:50   (empate de dos ceros; gana la izquierda)
```

### Tabla Comparativa de Tipos de Direcciones IPv6

| Tipo de Dirección IPv6 | Prefijo / Rango | Equivalente IPv4 y Alcance Operativo |
| :--- | :--- | :--- |
| **Global Unicast (GUA)** | `2000::/3` (`2xxx:` y `3xxx:`) | Equivalente a IPv4 pública; enrutable globalmente en Internet |
| **Unique Local (ULA)** | `fc00::/7` (`fd00::/8` con ID aleatorio) | Equivalente a RFC 1918; tráfico interno entre sedes, no enrutable en Internet |
| **Link-Local (LLA)** | `fe80::/10` | Obligatoria en toda interfaz IPv6 activa; válida solo en el enlace local (`next-hop` OSPF/BGP) |
| **Multicast** | `ff00::/8` | `ff02::1` todos los nodos, `ff02::2` routers, `ff02::5`/`::6` OSPFv3 |
| **Solicited-Node Multicast** | `ff02::1:ff00:0/104` + últimos 24 bits IPv6 | Usada por NDP para resolver MACs sin inundar con broadcast a toda la LAN |
| **Anycast** | Toma dirección del rango Unicast | Misma IP configurada en múltiples nodos (ej. DNS `2001:db8::53`); responde el más cercano por métrica |

### Cálculo Paso a Paso de EUI-64 (Interface ID desde MAC de 48 bits)
1. Divide la dirección MAC en dos bloques de 24 bits e inserta **`FF:FE`** en el centro. Ejemplo con `00:50:56:AA:BB:CC` → `0050:56FF:FEAA:BBCC`.
2. **Invierte el 7º bit (bit U/L, *Universal/Local*)** del primer byte. En `00` (`0000 0000`), invertir el 7º bit produce `0000 0010` = `02`. Resultado final: **`0250:56FF:FEAA:BBCC`**.
   - **Atajo hexadecimal para el segundo dígito del primer byte:** Si es `0, 1, 4, 5, 8, 9, C, D` suma `2`; si es `2, 3, 6, 7, A, B, E, F` resta `2`.

### Configuración Completa y Verificación IPv6 en Cisco IOS

```cisco
configure terminal
ipv6 unicast-routing
!
interface GigabitEthernet0/0
 description LAN-INGENIERIA-DUALSTACK
 ip address 192.168.50.1 255.255.255.192
 ipv6 address 2001:db8:10:1::/64 eui-64
 ipv6 address fe80::1 link-local
 no shutdown
!
interface GigabitEthernet0/1
 description WAN-P2P-R2
 ip address 192.168.50.113 255.255.255.252
 ipv6 address 2001:db8:10:ff00::1/64
 ipv6 address fe80::1 link-local
 no shutdown
end
!
show ipv6 interface brief
show ipv6 neighbors
```

Salida real de verificación en Cisco IOS:

```text
R1# show ipv6 interface brief
GigabitEthernet0/0     [up/up]
    FE80::1
    2001:DB8:10:1:250:56FF:FEAA:BBCC
GigabitEthernet0/1     [up/up]
    FE80::1
    2001:DB8:10:FF00::1
```

---

## 6. Escenario Práctico: Rediseño Corporativo con Dual-Stack y Validación por Python

Cuando una organización migra 4 sucursales hacia un esquema limpio con sumarización OSPF y verificación automatizada, el uso de librerías estándar como `ipaddress` en Python previene errores humanos antes de aplicar cambios en producción:

```python
import ipaddress

supernet = ipaddress.IPv4Network("10.20.0.0/21")
print(f"Bloque maestro: {supernet} ({supernet.num_addresses} IPs totales)")

# Dividir dinámicamente en subredes de tamaño variable sin solapamiento
sucursales = [("HQ-LAN", 24), ("DataCenter", 25), ("DMZ", 27), ("WAN-P2P", 30)]
cursor = int(supernet.network_address)

for nombre, prefijo in sucursales:
    subred = ipaddress.IPv4Network((cursor, prefijo))
    hosts = list(subred.hosts())
    print(f"{nombre:12s} -> {str(subred):18s} | Usables: {hosts[0]} - {hosts[-1]} | Wildcard: {subred.hostmask}")
    cursor = int(subred.broadcast_address) + 1
```

Salida esperada:

```text
Bloque maestro: 10.20.0.0/21 (2048 IPs totales)
HQ-LAN       -> 10.20.0.0/24       | Usables: 10.20.0.1 - 10.20.0.254     | Wildcard: 0.0.0.255
DataCenter   -> 10.20.1.0/25       | Usables: 10.20.1.1 - 10.20.1.126     | Wildcard: 0.0.0.127
DMZ          -> 10.20.1.128/27     | Usables: 10.20.1.129 - 10.20.1.158   | Wildcard: 0.0.0.31
WAN-P2P      -> 10.20.1.160/30     | Usables: 10.20.1.161 - 10.20.1.162   | Wildcard: 0.0.0.3
```

---

## 7. Errores Comunes y Troubleshooting en Producción

1. **Asignar la dirección de red o broadcast a un host:** Intentar configurar `192.168.50.64/26` o `192.168.50.63/26` en una interfaz provoca que Cisco IOS rechace el comando con `% Bad mask /26 for address 192.168.50.64`. Recuerda verificar primero los múltiplos del *Block Size*.
2. **Olvidar `ipv6 unicast-routing` en routers Cisco:** Sin este comando global, el router acepta direcciones IPv6 en sus interfaces, pero no reenvía paquetes IPv6 entre subredes ni envía anuncios **Router Advertisement (RA)** para SLAAC.
3. **Confundir máscara de subred con máscara Wildcard en OSPF:** Escribir `network 192.168.10.0 255.255.255.0 area 0` en lugar de `0.0.0.255` funciona en algunas versiones IOS porque la CLI la corrige automáticamente, pero en ACLs o distribuciones diferentes genera reglas completamente erróneas.
4. **Usar prefijos distintos a `/64` en LANs IPv6:** Aunque un `/112` o `/120` parece ahorrar direcciones, rompe **SLAAC**, **NDP** y diversas implementaciones de seguridad First-Hop como RA Guard. En LANs IPv6 usa siempre **`/64`**, reservando `/127` (RFC 6164) exclusivamente para enlaces punto a punto entre routers.

---

## 8. Checklist de Dominio y Verificación Rápida

- [ ] Puedo determinar en menos de 15 segundos Red, Primer Host, Último Host y Broadcast de cualquier IP/prefijo entre `/16` y `/32`.
- [ ] Ordeno siempre los requerimientos VLSM de mayor a menor y respeto la alineación binaria de cada bloque.
- [ ] Calculo sumarizaciones CIDR verificando que la dirección base sea múltiplo exacto del tamaño agregado.
- [ ] Convierto entre máscara decimal y Wildcard (`255.255.255.255 - Máscara`) y sé crear coincidencias pares/impares.
- [ ] Aplico las reglas RFC 5952 para comprimir IPv6 y derivo un Interface ID EUI-64 invirtiendo el 7º bit U/L.
