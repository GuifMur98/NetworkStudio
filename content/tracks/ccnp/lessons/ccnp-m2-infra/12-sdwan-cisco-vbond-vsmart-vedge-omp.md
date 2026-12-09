---
title: "Arquitectura Cisco SD-WAN: vManage, vBond, vSmart, vEdge/cEdge y OMP"
order: 12
duration: 50
objectives:
  - "Identificar los planos de Orquestación (vBond), Gestión (vManage), Control (vSmart) y Datos (vEdge/cEdge) en Cisco SD-WAN."
  - "Comprender el funcionamiento de OMP (Overlay Management Protocol), TLOCs y túneles IPsec/BFD sobre transportes heterogéneos."
examTopics: ["ENCOR-2.1", "ENCOR-2.3"]
lab: "ccnp-45-sdwan-viptela-control-plane"
quiz:
  - q: "¿Cuál es la responsabilidad única del controlador vBond dentro del fabric Cisco SD-WAN?"
    options:
      - "Orquestar la primera autenticación NAT traversal entre vEdge/cEdge y dirigirlos hacia vSmart y vManage"
      - "Reenviar tráfico de datos de usuarios finales"
      - "Calcular rutas SPF de OSPF interno"
      - "Almacenar respaldos de PCAP en Wireshark"
    answer: 0
    explain: "vBond reside normalmente con IP pública (o NAT 1:1) para autenticar identidades y proporcionar la lista de vSmarts y vManages."
  - q: "¿Qué protocolo distribuye rutas VPN, TLOCs y claves IPsec entre los controladores vSmart y los routers Edge?"
    options:
      - "OMP (Overlay Management Protocol)"
      - "EIGRP Named Mode"
      - "VTPv3"
      - "MPLS LDP"
    answer: 0
    explain: "OMP corre por defecto sobre conexiones TLS/DTLS permanentes hacia vSmart anunciando rutas OMP, TLOCs y Service Routes."
  - q: "¿Qué tres elementos componen un TLOC (Transport Locator) en Cisco SD-WAN?"
    options:
      - "System-IP, Color de transporte y Encapsulación (IPsec/GRE)"
      - "MAC address, VLAN ID y MTU"
      - "AS Number, Weight y MED"
      - "Subnet mask, Wildcard y Costo"
    answer: 0
    explain: "Un TLOC identifica un punto de terminación de túnel WAN mediante System-IP + Color (ej. biz-internet, mpls) + Encapsulación."
  - q: "¿Qué protocolo corre automáticamente sobre todos los túneles IPsec de datos entre TLOCs para medir pérdida, latencia y failover en tiempo real?"
    options:
      - "BFD (Bidirectional Forwarding Detection)"
      - "CDP"
      - "SMTP"
      - "IGMPv1"
    answer: 0
    explain: "BFD valida constantemente la salud del túnel (SLA loss/latency/jitter) permitiendo políticas Application-Aware Routing (AAR)."
---
## Para qué sirve este tema

Las arquitecturas WAN tradicionales basadas en routers independientes obligan a configurar manualmente listas de acceso, rutas BGP/OSPF, políticas QoS y túneles IPsec equipo por equipo, sin visibilidad de la calidad real de cada enlace hacia las aplicaciones SaaS o corporativas. **Cisco Catalyst SD-WAN** (anteriormente Viptela SD-WAN) desacopla por completo los cuatro planos operativos de red —gestión, orquestación, control y datos— permitiendo desplegar miles de sucursales mediante plantillas centralizadas, transportar datos sobre circuitos heterogéneos (MPLS, Internet comercial, LTE/5G) y conmutar tráfico automáticamente según SLA medido en tiempo real.

## Separación de los cuatro planos en Cisco SD-WAN

A diferencia de un router IOS clásico donde el plano de control, el plano de gestión y el plano de datos residen en el mismo chasis, Cisco SD-WAN distribuye estas funciones en componentes especializados autenticados mutuamente mediante certificados X.509 firmados por la PKI de la organización (`organization-name` idéntico en toda la red).

| Plano | Componente | Función principal | Protocolos y puertos clave |
| :--- | :--- | :--- | :--- |
| **Management Plane** | **Cisco vManage** | Consola única NMS, Device/Feature Templates, políticas, PKI y APIs REST | DTLS/TLS hacia controladores y Edges; HTTPS `443`/`8443` |
| **Orchestration Plane** | **Cisco vBond** | Primer punto de contacto, validación de lista blanca, NAT traversal y dirección a vSmart/vManage | **DTLS UDP `12346`** (siempre IP pública o NAT 1:1) |
| **Control Plane** | **Cisco vSmart** | Cálculo centralizado de rutas, distribución de llaves IPsec y aplicación de políticas de red/seguridad | DTLS/TLS permanente con **OMP** sobre UDP/TCP |
| **Data Plane** | **vEdge / cEdge (IOS-XE SD-WAN)** | Reenvío cifrado de paquetes entre sucursales, segmentación VPN y medición de SLA | **IPsec (ESP) / GRE** + sondas **BFD** automáticas |

Durante el arranque (*Zero-Touch Provisioning* o Bootstrap), un router **cEdge/vEdge** contacta primero a **vBond** por UDP `12346`. vBond verifica su número de serie y certificado contra la lista autorizada, detecta su IP pública/puerto tras NAT (STUN) y le entrega las direcciones IP de **vManage** y **vSmart**. Una vez establecidas las sesiones DTLS/TLS hacia vManage y vSmart, el Edge cierra la conexión permanente con vBond y pasa a operar bajo la supervisión de vSmart.

## Funcionamiento de OMP, TLOCs y Application-Aware Routing

**OMP (Overlay Management Protocol)** es el protocolo de plano de control que corre automáticamente dentro de los túneles DTLS/TLS entre los routers Edge y los controladores **vSmart** (los Edges nunca hablan OMP directamente entre sí, sino a través de vSmart que actúa como un Route Reflector centralizado). OMP anuncia tres tipos de rutas:
- **OMP Routes (vRoutes):** prefijos IP alcanzables en las VPNs de servicio (`VPN 1..511`, equivalentes a VRFs de usuario), anunciando como siguiente salto un **TLOC** en lugar de una IP física tradicional.
- **TLOC Routes (Transport Locators):** identifican cada interfaz WAN participante en el Overlay mediante una tupla única de tres elementos: **`System-IP` + `Color` + `Encapsulación`** (por ejemplo `10.255.1.1`, color `biz-internet` o `mpls`, encapsulación `ipsec`). Además transportan la IP pública/privada del transporte, pesos y claves públicas de cifrado IPsec generadas por cada Edge y redistribuidas por vSmart, eliminando la negociación IKE punto a punto tradicional.
- **Service Routes:** anuncian servicios L4-L7 insertados en la red (firewalls, balanceadores, IPS) para *Service Chaining* dinámico.

De forma paralela, todos los Edges forman una malla completa de túneles **IPsec** entre sus TLOCs permitidos (`restrict` o `allow-service` controla qué colores se hablan entre sí) y ejecutan **BFD** dentro de cada túnel IPsec. BFD mide continuamente pérdida de paquetes (*loss*), latencia y *jitter*. Con **Application-Aware Routing (AAR)**, una política centralizada en vSmart puede exigir que el tráfico de voz o Microsoft 365 utilice únicamente túneles con latencia menor a `150 ms` y pérdida menor al `1 %`, moviendo el flujo en milisegundos hacia el enlace MPLS o LTE si el enlace Internet se degrada, aunque la interfaz siga físicamente `UP`.

En la segmentación del router Edge, **`VPN 0`** está reservada exclusivamente para las interfaces de transporte WAN (Underlay), **`VPN 512`** se reserva para gestión fuera de banda (*OOB Management*), y **`VPN 1` a `511`** (excluyendo `512`) corresponden a las VRFs de servicio LAN corporativas.

## Configuración base en cEdge / vEdge y verificación CLI

```text
system
 host-name CEDGE-SUCURSAL1
 system-ip 10.255.1.11
 site-id 101
 organization-name "NetworkStudio-SDWAN"
 vbond 198.51.100.10
!
vpn 0
 interface GigabitEthernet1
  ip address 203.0.113.11 255.255.255.252
  no shutdown
  tunnel-interface
   encapsulation ipsec
   color biz-internet
   allow-service all
   no allow-service bgp
 !
 ip route 0.0.0.0 0.0.0.0 203.0.113.1
!
vpn 10
 name CORP-LAN
 interface GigabitEthernet2
  ip address 10.101.10.1 255.255.255.0
  no shutdown
```

Para comprobar en el plano de control y datos que las sesiones hacia vBond/vSmart/vManage están arriba, que OMP recibe rutas y TLOCs válidos, y que los túneles BFD entre sucursales están operativos:

```text
CEDGE-SUCURSAL1# show sdwan control connections
CEDGE-SUCURSAL1# show sdwan omp peers
CEDGE-SUCURSAL1# show sdwan omp routes
CEDGE-SUCURSAL1# show sdwan bfd sessions
```

## Errores comunes

- Configurar un `organization-name` con distinta ortografía o mayúsculas entre vBond, vSmart, vManage y el router Edge: los certificados fallarán la validación mutua y ninguna conexión de control subirá.
- Asignar la misma `system-ip` a dos routers distintos o confundir `system-ip` con una IP enrutable física: `system-ip` es un identificador lógico de 32 bits similar al Router-ID de OSPF y debe ser único por nodo.
- Colocar interfaces LAN corporativas dentro de `VPN 0` o interfaces de transporte WAN dentro de una VPN de servicio (`VPN 10`), rompiendo el aislamiento de transporte y el levantamiento de túneles IPsec.
- Olvidar habilitar `tunnel-interface` y definir un `color` bajo la interfaz WAN en `VPN 0`, impidiendo que el router forme sesiones de control DTLS/TLS ni túneles TLOC.

## Checklist antes de avanzar

- [ ] Describir la función exacta de **vManage**, **vBond**, **vSmart** y **vEdge/cEdge** en los cuatro planos.
- [ ] Enumerar los tres atributos que identifican un **TLOC** (`System-IP`, `Color`, `Encapsulación`).
- [ ] Explicar cómo **OMP** distribuye rutas, TLOCs y llaves IPsec sin negociación IKEv1/v2 malla completa entre Edges.
- [ ] Distinguir el propósito de `VPN 0` (transporte), `VPN 512` (gestión) y `VPN 1–511` (servicio LAN).
