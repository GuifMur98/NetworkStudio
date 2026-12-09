---
title: "Fundamentos de Redes IP: De Capa Física a Enrutamiento"
order: 1
category: "Fundamentos"
description: "Manual integral de ingeniería sobre arquitectura de redes, modelos OSI y TCP/IP, Ethernet, direccionamiento IPv4, cálculo VLSM y conmutación de paquetes."
readTimeMinutes: 45
---

# Manual Completo de Fundamentos de Redes IP

## 1. Introducción Técnica y Propósito Operativo en Entornos Reales

Todo intercambio de información digital —desde una consulta SQL hacia un clúster financiero hasta una llamada de voz sobre IP o la replicación de BGP en Internet— depende de un contrato estricto entre hardware y software conocido como pila de protocolos. Sin una separación limpia de responsabilidades, cualquier cambio en el medio físico (por ejemplo, migrar de cobre UTP Cat6a a fibra óptica monomodo) obligaría a reescribir las aplicaciones web, los navegadores y los sistemas operativos.

En operaciones reales de centros de datos y redes corporativas (*campus* y WAN), comprender los fundamentos de redes IP no es un ejercicio académico: es la base que permite interpretar capturas de paquetes con `tcpdump` o Wireshark, diagnosticar pérdidas silenciosas de rendimiento por fragmentación de MTU, predecir cómo reenviará una trama un switch de acceso frente a un router de borde y calcular esquemas de direccionamiento sin solapamientos. Este manual desciende desde las arquitecturas de referencia hasta la anatomía byte a byte de las cabeceras Ethernet, IPv4, TCP y UDP, culminando en el análisis completo del tránsito de un paquete extremo a extremo.

---

## 2. Arquitectura en Capas: Modelos OSI, TCP/IP y Encapsulación

La industria adopta dos modelos complementarios para razonar sobre las comunicaciones: el **Modelo de Referencia OSI (ISO/IEC 7498)**, de siete capas, ideal como vocabulario común de diagnóstico, y el **Modelo TCP/IP (RFC 1122)**, de cuatro o cinco capas en su formulación práctica moderna, que refleja fielmente cómo se implementan los protocolos en los kernels Linux, Windows y Cisco IOS.

![Encapsulación TCP/IP y estructura byte a byte del paquete IPv4](/illustrations/manuals/fundamentos-redes-ip.svg)

### Desglose Funcional Componente por Componente

1. **Capa 7, 6 y 5 (Aplicación, Presentación y Sesión en OSI / Capa de Aplicación en TCP/IP):** Generan y consumen los datos útiles de usuario. Aquí operan HTTP/HTTPS, DNS, SSH, SMTP, SNMP y protocolos de control como BGP. La capa de presentación gestiona la serialización (JSON, Protobuf, ASN.1) y el cifrado TLS, mientras que la capa de sesión coordina diálogos lógicos y tokens de estado. Su unidad de datos genérica se denomina **Datos (Payload)**.
2. **Capa 4 (Transporte):** Provee comunicación lógica proceso-a-proceso mediante números de puerto de 16 bits (`0–65535`). Su unidad de datos es el **Segmento** (en TCP) o **Datagrama** (en UDP). Segmenta flujos grandes según el **MSS (Maximum Segment Size)** para evitar fragmentación IP posterior.
3. **Capa 3 (Red / Internet):** Provee direccionamiento lógico jerárquico (IPv4/IPv6) y determinación de ruta entre redes distintas. Su PDU es el **Paquete**. Aquí intervienen el propio protocolo IP, ICMP para diagnóstico y control de errores, e IPsec para seguridad en capa de red.
4. **Capa 2 (Enlace de Datos):** Coordina el acceso al medio compartido o punto a punto dentro de un mismo dominio de difusión (*Broadcast Domain*). Se subdivide en **LLC (Logical Link Control, IEEE 802.2)** y **MAC (Media Access Control, IEEE 802.3)**. Su PDU es la **Trama (Frame)**, delimitada por cabeceras de origen/destino físico y una cola de verificación de integridad **FCS (Frame Check Sequence)**.
5. **Capa 1 (Física):** Traduce los bits lógicos (`0` y `1`) en señales físicas: niveles de voltaje PAM4/NRZ sobre pares trenzados UTP, pulsos láser sobre fibra óptica (1310 nm / 1550 nm) o modulación OFDM en radiofrecuencia Wi-Fi.

### Comparativa Operativa de Capas OSI frente a TCP/IP

| Capa OSI | Capa TCP/IP (5 niveles) | PDU Oficial | Identificador de Direccionamiento | Dispositivos / Mecanismos Típicos |
| :--- | :--- | :--- | :--- | :--- |
| **7. Aplicación / 6. Presentación / 5. Sesión** | **5. Aplicación** | Datos (*Payload*) | URI, FQDN, Sockets de aplicación | Firewalls L7, Balanceadores ADC, Proxies TLS |
| **4. Transporte** | **4. Transporte** | Segmento (TCP) / Datagrama (UDP) | Puertos origen/destino (16 bits) | Stack TCP/IP del host, NAT/PAT (port translation) |
| **3. Red** | **3. Internet** | Paquete | Dirección IPv4 (32 bits) / IPv6 (128 bits) | Routers, Switches L3 (SVI), Interfaces TUN/VPN |
| **2. Enlace de Datos** | **2. Enlace de Datos** | Trama (*Frame*) | Dirección MAC (48 bits) / VLAN Tag 802.1Q | Switches L2 (tabla CAM), NIC, Puntos de acceso |
| **1. Física** | **1. Física** | Bits / Símbolos | Codificación física (Manchester, 64b/66b) | Transceivers SFP+, Patch cords, Hubs/Repetidores |

---

## 3. Deep-Dive Técnico: Anatomía de la Trama Ethernet II y del Paquete IPv4

Para entender qué procesa exactamente un ASIC de conmutación o una interfaz de red, conviene examinar los bytes que viajan por el cable.

### Estructura de la Trama Ethernet II (IEEE 802.3)

- **Preámbulo (7 bytes) + SFD (1 byte):** Patrón alternante `10101010` seguido de `10101011` (*Start Frame Delimiter*). Sincroniza el reloj del receptor antes del primer bit de dirección; no forma parte del tamaño útil contabilizado en la MTU.
- **MAC Destino (6 bytes) y MAC Origen (6 bytes):** Identificadores de 48 bits. Los 24 bits iniciales constituyen el **OUI (Organizationally Unique Identifier)** asignado por el IEEE al fabricante (ej. `00:50:56` para VMware). El bit menos significativo del primer byte indica si la dirección es **Unicast (`0`)** o **Multicast/Broadcast (`1`)**; el segundo bit menos significativo indica si es administrada universalmente (**UAA `0`**) o localmente (**LAA `1`**).
- **Etiqueta 802.1Q opcional (4 bytes):** Presente en enlaces troncales (*Trunks*). Inserta el TPID `0x8100`, 3 bits de prioridad **PCP (CoS)**, 1 bit **DEI** y 12 bits de **VLAN ID** (`1–4094`).
- **EtherType (2 bytes):** Declara el protocolo encapsulado: `0x0800` para IPv4, `0x0806` para ARP, `0x86DD` para IPv6 y `0x8847` para MPLS Unicast.
- **Payload (46 a 1500 bytes):** Carga útil. Si un paquete IP es menor a 46 bytes (por ejemplo, un ACK TCP vacío sin opciones de 40 bytes totales), Ethernet rellena con ceros (*padding*) hasta alcanzar la trama mínima de 64 bytes (incluyendo los 18 bytes de cabecera + FCS) necesaria para la detección de colisiones en redes CSMA/CD heredadas.
- **FCS (4 bytes):** Suma de comprobación **CRC-32**. Si un switch o NIC detecta que el CRC calculado al recibir la trama difiere del FCS adjunto, descarta silenciosamente la trama e incrementa el contador `CRC errors` en la interfaz.

### Anatomía Byte a Byte del Encabezado IPv4 (RFC 791)

Una cabecera IPv4 estándar ocupa **20 bytes** (5 palabras de 32 bits cuando `IHL = 5`), ampliables hasta 60 bytes si incluye opciones IP:

1. **Version (4 bits):** Siempre `4` (`0100`) en IPv4.
2. **IHL — Internet Header Length (4 bits):** Longitud de la cabecera medida en palabras de 32 bits. El valor mínimo válido es `5` ($5 \times 4 = 20$ bytes).
3. **DSCP (6 bits) + ECN (2 bits):** Originalmente *Type of Service* (ToS). DSCP clasifica la prioridad de Calidad de Servicio (QoS, por ejemplo `EF` = 46 para VoIP), y ECN señaliza congestión sin descartar paquetes.
4. **Total Length (16 bits):** Tamaño total del paquete IPv4 (cabecera + payload) en bytes, con máximo teórico de `65,535` bytes.
5. **Identification (16 bits), Flags (3 bits) y Fragment Offset (13 bits):** Coordinan la fragmentación cuando el paquete supera la MTU del enlace saliente y el bit **DF (Don't Fragment)** está en `0`. Si `DF = 1` y el paquete excede la MTU, el router lo descarta y devuelve un mensaje **ICMP Type 3 Code 4 (*Fragmentation Needed*)**, base del mecanismo **PMTUD (Path MTU Discovery)**.
6. **TTL — Time to Live (8 bits):** Contador de saltos máximo (habitualmente inicializado en `64` en Linux/macOS, `128` en Windows y `255` en equipos Cisco). Cada router que reenvía el paquete decrementa el TTL en `1` y recalcula el **Header Checksum**. Si llega a `0`, descarta el paquete y envía **ICMP Time Exceeded (Type 11 Code 0)** al origen, mecanismo que explotan `traceroute` y `tracert`.
7. **Protocol (8 bits):** Identifica el protocolo de capa superior: `1` (ICMP), `6` (TCP), `17` (UDP), `47` (GRE), `50` (ESP), `89` (OSPF).
8. **Header Checksum (16 bits):** Verifica exclusivamente la integridad de la cabecera IPv4 (no del payload), motivo por el cual debe recalcularse en cada salto cuando cambia el TTL.
9. **Source IP (32 bits) y Destination IP (32 bits):** Direcciones lógicas origen y destino que permanecen invariables extremo a extremo, salvo que intervenga un dispositivo **NAT/PAT**.

### Conmutación Capa 2 (Tabla CAM) y Transporte TCP vs UDP

En la capa de enlace, un switch Ethernet aprende direcciones dinámicamente inspeccionando únicamente la **MAC de origen** de cada trama entrante y registrando el par `(MAC, VLAN, Puerto, Aging Timer=300s)` en su memoria **CAM (Content Addressable Memory)**. Para decidir la salida, busca la **MAC de destino**: si existe entrada, reenvía solo por ese puerto (*Unicast Forwarding*); si no existe (*Unknown Unicast*) o es `FF:FF:FF:FF:FF:FF` (*Broadcast*) o Multicast sin IGMP Snooping, replica la trama por todos los puertos de la misma VLAN salvo el de entrada (*Flooding*).

En la capa de transporte, la elección entre TCP y UDP condiciona latencia, confiabilidad y comportamiento bajo congestión:

| Atributo Técnico | TCP (RFC 9293) | UDP (RFC 768) |
| :--- | :--- | :--- |
| **Establecimiento de sesión** | Handshake de 3 vías (`SYN` → `SYN-ACK` → `ACK`) y cierre ordenado (`FIN`/`ACK` o `RST`) | Sin estado (*Stateless*); el datagrama se transmite inmediatamente |
| **Garantía de entrega y orden** | Números de secuencia y acuse de recibo (`SEQ`/`ACK`), retransmisión por timeout o Triple Duplicate ACK | Mejor esfuerzo (*Best-Effort*); la aplicación gestiona pérdidas si lo requiere (ej. QUIC) |
| **Control de flujo y congestión** | Ventana deslizante (`rwnd`) con escalado RFC 7323 y algoritmos de congestión (`CUBIC`, `BBR`) | Ninguno a nivel de protocolo; puede saturar enlaces si la app no limita tasa |
| **Sobrecarga mínima** | 20 bytes de cabecera (hasta 60 bytes con MSS, SACK, Timestamps) | 8 bytes fijos (Puerto Origen, Destino, Longitud, Checksum) |
| **Carga de trabajo ideal** | HTTPS, SSH, SQL, BGP, transferencia de archivos y replicación transaccional | DNS, DHCP, VoIP (RTP), SNMP, syslog UDP, túneles WireGuard y QUIC (HTTP/3) |

---

## 4. Direccionamiento IPv4, Subnetting y Proceso Completo de Enrutamiento

Una dirección IPv4 de 32 bits se divide mediante la **máscara de subred** en una porción de red (bits contiguos en `1`) y una porción de host (bits en `0`). El espacio privado definido en **RFC 1918** reserva tres rangos no enrutables en Internet pública:
- `10.0.0.0/8` (`10.0.0.0` – `10.255.255.255`, 16,777,214 hosts).
- `172.16.0.0/12` (`172.16.0.0` – `172.31.255.255`, 1,048,574 hosts).
- `192.168.0.0/16` (`192.168.0.0` – `192.168.255.255`, 65,534 hosts por bloque global dividido en 256 redes `/24`).

Adicionalmente, **RFC 6598** reserva `100.64.0.0/10` para **CGNAT (Carrier-Grade NAT)** en proveedores de acceso, evitando colisiones con redes `10.x` o `192.168.x` de los abonados.

### Las Fórmulas de Oro del Subnetting
Si se toman $n$ bits prestados de la porción de host original y restan $h$ bits de host en `0`:
- Subredes disponibles: $2^n$
- Hosts utilizables por subred: $2^h - 2$ (descontando la dirección de red con todos los bits de host en `0` y la dirección de broadcast dirigido con todos los bits de host en `1`). En enlaces punto a punto entre routers modernos se admite `/31` (**RFC 3021**) sin dirección de broadcast, ofreciendo 2 IPs utilizables.

### Mecánica Paso a Paso del Enrutamiento de un Paquete
Cuando el host `192.168.10.25/24` desea enviar tráfico a `10.20.30.50`:
1. **Evaluación local (Operación AND):** El kernel aplica su máscara `255.255.255.0` sobre su propia IP (`192.168.10.0`) y sobre la IP destino (`10.20.30.0`). Al no coincidir, determina que el destino es **remoto**.
2. **Resolución del Default Gateway (ARP):** Consulta su tabla de rutas local y selecciona la puerta de enlace (`192.168.10.1`). Si no conoce la MAC del router en su caché ARP, emite un **ARP Request** broadcast (`FF:FF:FF:FF:FF:FF`) preguntando *"Who has 192.168.10.1?"*; el router responde con un **ARP Reply** unicast entregando su MAC.
3. **Encapsulación en el origen:** El paquete IP lleva `Src IP: 192.168.10.25`, `Dst IP: 10.20.30.50`, `TTL: 64`. La trama Ethernet lleva `Src MAC: MAC_PC`, `Dst MAC: MAC_Router_LAN`.
4. **Decisión de reenvío en el Router (Longest Prefix Match):** El router recibe la trama, valida el FCS, retira la cabecera de capa 2 y busca `10.20.30.50` en su **FIB (Forwarding Information Base)** generada desde la tabla de rutas (**RIB**). Si existen dos rutas coincidentes (`10.20.0.0/16` y `10.20.30.0/24`), siempre gana el **prefijo más largo (`/24`)** sin importar la distancia administrativa o métrica entre prefijos de distinta longitud.
5. **Reescritura L2 y decremento TTL:** El router decrementa el `TTL` a `63`, recalcula el checksum IPv4, consulta ARP para la IP del siguiente salto en la interfaz saliente y construye una **nueva trama Ethernet** con su propia MAC saliente como origen y la MAC del siguiente salto como destino. Las direcciones IP originales permanecen intactas.

---

## 5. Inspección Práctica y Comandos de Verificación en Linux y Cisco IOS

A continuación se muestran capturas reales de verificación en un host Linux y en un router Cisco IOS para observar ARP, tabla de rutas, proceso de encapsulación y estado L2/L3.

### Bloque 1: Diagnóstico del Stack TCP/IP, ARP y Rutas en Linux

```bash
# 1. Verificar interfaz, MAC, MTU e IPv4 asignada
ip -br addr show dev eth0
ip link show dev eth0

# 2. Consultar tabla de enrutamiento local (RIB del kernel) y caché ARP/Neighbor
ip route show
ip neigh show

# 3. Simular la decisión de ruta exacta para un destino remoto
ip route get 10.20.30.50

# 4. Capturar exactamente el handshake TCP (SYN, SYN-ACK, ACK) y cabeceras Ethernet/IP
sudo tcpdump -i eth0 -nn -e -c 4 host 10.20.30.50 and port 443
```

Salida esperada de verificación:

```text
eth0             UP             192.168.10.25/24
2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP mode DEFAULT
    link/ether 52:54:00:1a:2b:3c brd ff:ff:ff:ff:ff:ff

default via 192.168.10.1 dev eth0 proto static metric 100
192.168.10.0/24 dev eth0 proto kernel scope link src 192.168.10.25 metric 100
192.168.10.1 dev eth0 lladdr 00:1e:bd:44:88:01 REACHABLE

10.20.30.50 via 192.168.10.1 dev eth0 src 192.168.10.25 uid 1000

12:04:11.102341 52:54:00:1a:2b:3c > 00:1e:bd:44:88:01, ethertype IPv4 (0x0800), length 74: 192.168.10.25.51422 > 10.20.30.50.443: Flags [S], seq 291847102, win 64240, options [mss 1460,sackOK,TS val 182910 ecr 0,nop,wscale 7], length 0
12:04:11.114980 00:1e:bd:44:88:01 > 52:54:00:1a:2b:3c, ethertype IPv4 (0x0800), length 74: 10.20.30.50.443 > 192.168.10.25.51422: Flags [S.], seq 881029411, ack 291847103, win 65160, options [mss 1460,sackOK,TS val 992014 ecr 182910,nop,wscale 7], length 0
```

Observa en la salida de `tcpdump -e` cómo el origen L2 es la MAC del host (`52:54:00:1a:2b:3c`) y el destino L2 es **la MAC del router (`00:1e:bd:44:88:01`)**, nunca la del servidor final `10.20.30.50`, mientras las IPs corresponden a los extremos reales y el campo `mss 1460` equivale a `1500 (MTU) - 20 (IPv4) - 20 (TCP)`.

### Bloque 2: Configuración de Interfaces, Tabla CAM y Verificación en Cisco IOS

```cisco
configure terminal
interface GigabitEthernet0/0
 description LAN-INGENIERIA
 ip address 192.168.10.1 255.255.255.0
 no shutdown
!
interface GigabitEthernet0/1
 description ENLACE-CORE-R2
 ip address 172.16.0.1 255.255.255.252
 no shutdown
!
ip route 10.20.30.0 255.255.255.0 172.16.0.2
end
!
show ip interface brief
show ip route
show ip arp
```

Salida de verificación en Cisco IOS:

```text
Router# show ip route
Codes: L - local, C - connected, S - static, O - OSPF
Gateway of last resort is not set

      10.0.0.0/24 is subnetted, 1 subnets
S        10.20.30.0 [1/0] via 172.16.0.2
      172.16.0.0/16 is variably subnetted, 2 subnets, 2 masks
C        172.16.0.0/30 is directly connected, GigabitEthernet0/1
L        172.16.0.1/32 is directly connected, GigabitEthernet0/1
      192.168.10.0/24 is variably subnetted, 2 subnets, 2 masks
C        192.168.10.0/24 is directly connected, GigabitEthernet0/0
L        192.168.10.1/32 is directly connected, GigabitEthernet0/0
```

---

## 6. Escenario Práctico Resuelto: Diagnóstico de Latencia y Paquetes Descartados en Enlace WAN

**Contexto:** Un servidor de base de datos en `192.168.10.50/24` responde normalmente al `ping` básico desde la sucursal `10.20.30.50/24`, pero las consultas SQL grandes que devuelven miles de filas se quedan colgadas indefinidamente tras el handshake TLS/TCP.

**Análisis paso a paso:**
1. El `ping` estándar envía paquetes ICMP de 64 bytes (`84 bytes` con cabecera IP). Que funcione confirma conectividad L1–L3 bidireccional, ARP correcto y rutas válidas en ambos sentidos.
2. El enlace WAN entre las sedes atraviesa un túnel GRE/IPsec cuya interfaz tiene una **MTU reducida a 1400 bytes**.
3. Al establecer la sesión TCP, ambos extremos negocian `MSS = 1460` (asumiendo MTU Ethernet de 1500 bytes) y el servidor envía segmentos de datos con el bit **DF=1** activado (comportamiento predeterminado en Linux/Windows modernos para PMTUD).
4. Cuando el paquete de 1500 bytes llega al router de borde del túnel GRE, este no puede fragmentar porque `DF=1`, descarta el paquete y envía un mensaje **ICMP Type 3 Code 4 (Next-Hop MTU = 1400)** hacia el servidor.
5. **Causa raíz:** Un firewall intermedio estaba bloqueando todo el tráfico ICMP entrante por una política restrictiva mal diseñada, impidiendo que el servidor recibiera el aviso de PMTUD (**agujero negro de PMTUD / *PMTUD Blackhole***).
6. **Solución definitiva:** Permitir los mensajes ICMP esenciales (`fragmentation-needed` y `time-exceeded`) en el firewall y configurar `ip tcp adjust-mss 1360` en la interfaz del túnel en Cisco IOS para que los paquetes nunca superen los 1400 bytes en tránsito.

---

## 7. Errores Comunes y Troubleshooting en Producción

1. **Máscara inconsistente entre host y gateway:** Configurar un host con `/25` (`255.255.255.128`) en una red donde el router opera en `/24` (`255.255.255.0`). Si el host `192.168.10.20/25` intenta hablar con `192.168.10.200`, la operación AND le indicará que está en otra subred y enviará el tráfico al router, causando enrutamiento asimétrico o fallos de ARP si el proxy ARP está deshabilitado.
2. **Duplex Mismatch en enlaces Ethernet heredados:** Cuando un extremo se fija manualmente a `100/Full` y el otro permanece en `auto`, la autonegociación falla y el extremo automático cae a `100/Half` por estándar IEEE 802.3. Esto provoca colisiones tardías (`late collisions`) en un lado y errores `CRC` en el otro, degradando el throughput TCP por debajo del 5 %.
3. **Agotamiento o contaminación de la tabla CAM (MAC Flooding):** Un puerto de acceso mal asegurado que recibe miles de tramas con MAC origen falsificada llena la memoria CAM del switch, forzándolo a actuar como un hub (*fail-open flooding*) y exponiendo tráfico unicast a atacantes en la misma VLAN.
4. **Confundir TTL con tiempo en segundos:** El campo TTL es un contador de saltos de capa 3 (routers). Si un flujo atraviesa switches L2 puros, el TTL no se decrementa porque los switches no procesan la cabecera IPv4.

---

## 8. Checklist de Dominio y Verificación Rápida

- [ ] Diferencio sin ambigüedad los cuatro niveles de PDU: Datos (L7), Segmento/Datagrama (L4), Paquete (L3) y Trama (L2).
- [ ] Puedo identificar el campo `EtherType` (`0x0800`, `0x0806`, `0x86DD`, `0x8100`) y explicar la función de `FCS/CRC-32`.
- [ ] Comprendo por qué la tabla CAM aprende por **MAC origen** y reenvía por **MAC destino**.
- [ ] Conozco los 20 bytes estándar de una cabecera IPv4, la función del bit `DF` en PMTUD y por qué el `Header Checksum` cambia en cada salto.
- [ ] Puedo explicar paso a paso qué cambia y qué permanece fijo (IPs vs MACs vs TTL) cuando un paquete atraviesa tres routers.
- [ ] Domino las tres familias privadas RFC 1918, el bloque CGNAT RFC 6598 y la regla de **Longest Prefix Match**.
