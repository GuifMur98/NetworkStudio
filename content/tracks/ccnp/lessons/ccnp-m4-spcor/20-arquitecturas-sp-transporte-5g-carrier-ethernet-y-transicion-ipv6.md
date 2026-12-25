---
title: "Arquitecturas Service Provider: Transporte Óptico, 5G xHaul, Carrier Ethernet, NSR/NSF y Transición IPv6"
order: 20
duration: 50
objectives:
  - "Describir las tecnologías de acceso y transporte óptico/5G del núcleo Service Provider (DWDM, PON/GPON, Routed Optical Networking y 5G vRAN/ORAN xHaul)."
  - "Diferenciar los servicios Carrier Ethernet (E-Line, E-Tree, E-LAN), 802.1ad Q-in-Q, 802.1ah PBB, G.8032 ERPS y Y.1731 OAM."
  - "Comparar alta disponibilidad NSF frente a NSR y los mecanismos de transición IPv6 de operador (CGNAT/NAT444, NAT64, DS-Lite y MAP-T)."
examTopics: ["SPCOR-1.1.b-d", "SPCOR-2.7", "SPCOR-2.8", "SPCOR-4.2"]
lab: "ccnp-30-evpn-vpls"
quiz:
  - q: "¿Cuál es la principal ventaja arquitectónica de Routed Optical Networking (RON) frente al transporte óptico DWDM separado tradicional?"
    options:
      - "Elimina por completo las interfaces ópticas coherentes en routers."
      - "Integra transceptores coherentes 400G ZR/ZR+ directamente en los routers IP/SRv6 eliminando capas intermedias de transponders dedicados."
      - "Sustituye la fibra monomodo por cable coaxial DOCSIS."
      - "Deshabilita BGP y Segment Routing en la red del proveedor."
    answer: 1
    explain: "Routed Optical Networking converge la capa IP y óptica insertando ópticas coherentes 400G ZR/ZR+ directamente en los routers, reduciendo CAPEX, consumo eléctrico y nodos intermedios."
  - q: "En servicios Carrier Ethernet definidos por el MEF, ¿qué diferencia a E-Line de E-LAN?"
    options:
      - "E-Line provee conectividad punto a punto (VPWS/EVPN-VPWS) y E-LAN multipunto a multipunto (VPLS/EVPN) emulando un switch LAN distribuido."
      - "E-Line solo soporta tráfico UDP y E-LAN solo TCP."
      - "E-LAN impide la comunicación entre sitios Leaf y requiere un único Root."
      - "E-Line opera exclusivamente en Capa 3 con OSPF."
    answer: 0
    explain: "MEF clasifica E-Line como servicio P2P (dos UNIs), E-LAN como multipunto a multipunto (M2M) y E-Tree como raíz-a-hojas (Rooted-Multipoint)."
  - q: "¿Qué ventaja ofrece NSR (Non-Stop Routing) respecto a NSF (Non-Stop Forwarding) / Graceful Restart durante una conmutación de Procesador de Ruta (RP)?"
    options:
      - "NSF no requiere soporte de los vecinos, mientras NSR sí."
      - "NSR sincroniza internamente el estado completo de BGP/OSPF/IS-IS entre la RP activa y standby sin depender de extensiones Graceful Restart en los routers vecinos."
      - "NSR detiene todo el reenvío de datos durante 120 segundos para reconverger."
      - "NSF cifra las tablas de etiquetas MPLS con AES-256."
    answer: 1
    explain: "Con NSR, los peers externos ni siquiera perciben el failover de la RP porque el estado TCP y de protocolo se replica internamente hacia la RP standby."
  - q: "¿Cuál de los siguientes mecanismos de transición IPv6 de operador es completamente stateless en la traducción IPv4-sobre-IPv6 eliminando la tabla de estados por sesión en el router de borde (BR)?"
    options:
      - "CGNAT NAT444 con logging por sesión."
      - "Stateful NAT64 + DNS64."
      - "MAP-T (Mapping of Address and Port using Translation)."
      - "Proxy HTTP explícito IPv4."
    answer: 2
    explain: "MAP-T calcula algorítmicamente el mapeo entre direcciones/puertos IPv4 e IPv6 sin mantener estado por flujo en el Border Relay, escalando a millones de suscriptores."
---
## Para qué sirve este tema

El examen **Cisco SPCOR (`350-501`)** evalúa la arquitectura integral de un operador de telecomunicaciones más allá de MPLS y BGP. Un proveedor moderno combina fibra óptica de alta capacidad (**DWDM / RON**), redes de acceso **xPON** y **5G xHaul**, servicios empresariales **Carrier Ethernet (MEF)**, alta disponibilidad sin pérdida de sesiones (**NSF/NSR**) y estrategias masivas de agotamiento IPv4 (**CGNAT, NAT64, DS-Lite, MAP-T**). Conocer cómo encajan estas capas permite diseñar redes convergentes escalables.

## Transporte Óptico, Acceso PON y Arquitectura 5G xHaul (`SPCOR 1.1.b-d`)

1. **DWDM (*Dense Wavelength Division Multiplexing*) y Routed Optical Networking (RON):** DWDM multiplexa decenas de longitudes de onda (canales lambda de 100G/400G/800G) sobre un único par de fibra óptica monomodo. La arquitectura tradicional separaba el plano óptico (transponders ROADM) del plano IP. **Routed Optical Networking (RON)** fusiona ambas capas instalando módulos ópticos coherentes **400G QSFP-DD ZR / ZR+** directamente dentro de routers Cisco 8000 / NCS 5500, gestionados de forma unificada mediante Segment Routing y controladores ópticos SDN.
2. **Redes Ópticas Pasivas (GPON / XGS-PON):** Entregan conectividad residencial y corporativa punto-a-multipunto mediante splitters ópticos pasivos desde una **OLT** central hacia múltiples **ONT/ONU** (hasta `2.488/1.244 Gbps` en GPON y `10 Gbps` simétricos en XGS-PON).
3. **Transporte 5G (vRAN / Open RAN y xHaul):** 5G desagrega la estación base (`gNodeB`) en tres bloques funcionales conectados por la red de transporte **xHaul**:
   - **Fronthaul (RU ↔ DU):** Exige latencias ultra-bajas (`< 100–250 µs`) mediante **eCPRI** sobre Ethernet y sincronización precisa **PTP G.8275.1 / SyncE**.
   - **Midhaul (DU ↔ CU):** Conecta unidades distribuidas y centralizadas (latencia ~1.5–10 ms) sobre **Segment Routing / EVPN**.
   - **Backhaul (CU ↔ 5G Core UPF/AMF):** Transporte IP/MPLS o SRv6 hacia el núcleo 5G y salidas a Internet/MEC (*Multi-access Edge Computing*).

## Carrier Ethernet, Encapsulación L2 y OAM (`SPCOR 4.2`)

El estándar **MEF (*Metro Ethernet Forum*)** define tres topologías lógicas de servicio sobre Ethernet:
- **E-Line:** Servicio punto a punto entre dos UNIs (implementado sobre **VPWS / EVPN-VPWS**).
- **E-LAN:** Servicio multipunto a multipunto donde todos los sitios se ven como una misma LAN (implementado sobre **VPLS / EVPN**).
- **E-Tree:** Topología Hub-and-Spoke L2 donde los sitios *Leaf* solo pueden comunicarse con sitios *Root*, bloqueando tráfico directo Leaf-a-Leaf.

En la encapsulación física y protección de anillos destacan cuatro estándares:
- **IEEE 802.1ad (Q-in-Q / Provider Bridges):** Inserta una etiqueta externa **S-VLAN** (`TPID 0x88A8`) delante de la **C-VLAN** del cliente (`0x8100`), aislando los 4094 IDs de VLAN del cliente dentro de una S-VLAN única del operador.
- **IEEE 802.1ah (PBB — Provider Backbone Bridges):** Encapsula MAC-in-MAC (`B-MAC` del core + `I-SID` de 24 bits para 16 millones de servicios), ocultando las MACs de los clientes al núcleo del operador (base conceptual de **PBB-EVPN**).
- **ITU-T G.8032 (ERPS — Ethernet Ring Protection Switching):** Protege topologías en anillo Ethernet bloqueando un enlace *RPL (Ring Protection Link)* y conmutando en `< 50 ms` ante cortes de fibra.
- **ITU-T Y.1731 / IEEE 802.1ag (CFM & Performance Monitoring):** Provee **OAM** proactivo en Capa 2: *Continuity Check Messages (CCM)*, *Loopback*, *Linktrace* y medición continua de pérdida de tramas, latencia y *jitter* para SLAs empresariales.

| Tecnología Carrier Ethernet | Estándar | Propósito técnico principal |
| :--- | :--- | :--- |
| **Q-in-Q (S-Tag + C-Tag)** | IEEE 802.1ad | Apilar etiqueta de operador (`0x88A8`) sobre VLANs del cliente (`0x8100`) |
| **PBB (MAC-in-MAC)** | IEEE 802.1ah | Escalar servicios (`I-SID` 24 bits) ocultando MACs de cliente al core |
| **ERPS (Anillo < 50 ms)** | ITU-T G.8032 | Evitar bucles y conmutar anillos metro Ethernet en sub-50 ms |
| **Ethernet OAM / SLA** | Y.1731 / 802.1ag | Detección de fallos (CCM) y telemetría de retardo/pérdida |

## Alta Disponibilidad de Plano de Control: NSF vs. NSR (`SPCOR 2.8`)

En chasis de operador con dos Procesadores de Ruta (**Active RP** y **Standby RP**):
- **NSF (*Non-Stop Forwarding*) / Graceful Restart:** Cuando falla la RP activa, la RP standby reinicia los procesos de enrutamiento y negocia con los **routers vecinos** mediante capacidades BGP/OSPF/IS-IS Graceful Restart que sigan reenviando tráfico con la FIB congelada (*stale routes*) durante un periodo de gracia mientras reconverge. **Limitación:** exige soporte y cooperación explícita de los vecinos.
- **NSR (*Non-Stop Routing*):** Replica continuamente en tiempo real el estado completo de sesiones TCP y bases de datos BGP/OSPF/IS-IS/LDP desde la RP activa hacia la standby mediante checkpointing interno. Si la RP activa cae, la standby asume el control manteniendo los sockets TCP vivos de forma **totalmente transparente** sin necesitar cooperación ni extensiones en los vecinos.

## Estrategias de Transición IPv6 de Operador (`SPCOR 2.7`)

Ante el agotamiento global de IPv4, los ISP despliegan IPv6 nativo manteniendo acceso hacia servicios IPv4 mediante cuatro modelos:

| Mecanismo | Estado en el Core | Funcionamiento clave | Ventaja / Compromiso |
| :--- | :--- | :--- | :--- |
| **CGNAT (NAT444)** | Stateful | Doble NAT: el CPE hace NAT a RFC 6598 (`100.64.0.0/10`) y el ISP traduce a pool público | Fácil despliegue; exige log masivo de puertos por regulación legal y rompe P2P |
| **NAT64 + DNS64** | Stateful (o stateless SIIT) | Clientes IPv6-only consultan DNS64 (sintetiza IPv6 con prefijo `64:ff9b::/96` para destinos IPv4) y el gateway traduce 6↔4 | Elimina IPv4 en el acceso; falla con literales IPv4 embebidos |
| **DS-Lite (Dual-Stack Lite)** | Stateful en AFTR | CPE encapsula IPv4 dentro de túnel **IPv6 (IP-in-IP)** hacia el **AFTR**, que aplica NAT44 hacia Internet | Red de acceso IPv6-only sin asignar IPv4 al CPE; AFTR concentra estado |
| **MAP-T / MAP-E** | **Stateless** en BR | Asigna al CPE una IPv4 compartida + rango específico de puertos (**PSID**) codificado algorítmicamente en su prefijo IPv6 | Máxima escalabilidad sin tablas de sesiones en el Border Relay; requiere CPE compatible |

```text
! Ejemplo conceptual de verificación Q-in-Q y NSF/NSR en Cisco IOS-XR
RP/0/RP0/CPU0:PE1# show ethernet service instance detail
RP/0/RP0/CPU0:PE1# show bgp nsr
RP/0/RP0/CPU0:PE1# show redundancy summary
```

## Errores comunes

- **Confundir `E-Tree` con `E-LAN` en diseños MEF:** usar `E-LAN` cuando las sucursales (*Leaf*) no deben intercambiar tráfico L2 entre sí viola el aislamiento del servicio y genera tráfico lateral no deseado.
- **Activar NSF esperando cero impacto cuando los peers vecinos no soportan Graceful Restart:** sin la capacidad negociada en el `OPEN` de BGP o `Hello` de OSPF, el vecino tumbará la adyacencia al expirar el *Hold Timer*.
- **Usar direcciones `10.0.0.0/8` privadas en la red CGNAT intermedia del ISP:** solapan con las redes LAN corporativas de los clientes; la IANA reservó el bloque **`100.64.0.0/10` (RFC 6598)** específicamente para Carrier-Grade NAT.
- **Desplegar `DNS64 + NAT64` para aplicaciones con direcciones IPv4 hardcodeadas:** si la aplicación no realiza consulta DNS (ej. llamadas SIP o IoT antiguas), DNS64 no puede sintetizar el prefijo `64:ff9b::/96` y se requiere `464XLAT` (CLAT en el cliente).

## Checklist antes de avanzar

- [ ] Diferencio el transporte DWDM tradicional frente a **Routed Optical Networking (RON)** y los segmentos **5G Fronthaul/Midhaul/Backhaul**.
- [ ] Distingo los servicios MEF (**E-Line**, **E-LAN**, **E-Tree**) junto con **802.1ad Q-in-Q**, **802.1ah PBB**, **G.8032** y **Y.1731 OAM**.
- [ ] Contrasto **NSF** (cooperación de vecinos) frente a **NSR** (replicación interna de estado TCP/routing).
- [ ] Selecciono entre **CGNAT (`100.64.0.0/10`)**, **NAT64/DNS64**, **DS-Lite** y **MAP-T (stateless)** según los requisitos del operador.
