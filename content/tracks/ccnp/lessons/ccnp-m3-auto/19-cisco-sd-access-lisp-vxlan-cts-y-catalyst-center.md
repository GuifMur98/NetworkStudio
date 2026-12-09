---
title: "Cisco SD-Access (Campus Fabric): LISP, VXLAN-GPO, TrustSec y Catalyst Center"
order: 19
duration: 55
objectives:
  - "Comprender los tres planos de Cisco SD-Access: Control Plane (LISP EID/RLOC), Data Plane (VXLAN-GPO) y Policy Plane (TrustSec SGT)."
  - "Diferenciar los roles físicos y lógicos del Campus Fabric: Edge Node, Border Node, Control Plane Node e Intermediate Node."
  - "Analizar cómo Cisco Catalyst Center (DNA Center) y Cisco ISE automatizan Underlay IS-IS, Overlay y microsegmentación por Virtual Networks (VN)."
examTopics: ["ENCOR 1.2", "ENCOR 1.3"]
lab: "ccnp-20-lisp-vxlan-fundamentos"
quiz:
  - q: "En Cisco SD-Access, ¿qué protocolo opera en el Control Plane del Overlay mapeando la identidad del endpoint (EID) con la ubicación física del switch Edge (RLOC)?"
    options:
      - "LISP (Locator/ID Separation Protocol)"
      - "Spanning Tree MSTP"
      - "RIPv2"
      - "VTPv3"
    answer: 0
    explain: "SD-Access utiliza LISP como plano de control: cuando un usuario se conecta a cualquier Edge Node, su IP/MAC (EID) se registra ante el Control Plane Node apuntando a la Loopback (RLOC) de ese Edge."
  - q: "¿Qué modificación específica realiza Cisco SD-Access sobre la cabecera VXLAN estándar en el plano de datos?"
    options:
      - "Utiliza VXLAN-GPO (Group Policy Option) para transportar tanto el VNID (VRF/Segmento L3) como el SGT (Security Group Tag de 16 bits) en cada paquete"
      - "Reemplaza UDP por TCP puerto 23"
      - "Elimina las direcciones IP del Underlay"
      - "Reduce el VNI de 24 bits a 8 bits"
    answer: 0
    explain: "VXLAN-GPO inserta el VNID (macro-segmentación Virtual Network) y el SGT (micro-segmentación TrustSec) dentro de la cabecera VXLAN sobre UDP 4789."
  - q: "¿Qué rol del Fabric SD-Access conecta la red Campus Fabric hacia Internet, WAN, Data Center o firewalls externos?"
    options:
      - "Border Node (External / Anywhere Border)"
      - "Intermediate Node (solo Underlay)"
      - "Edge Node exclusivamente"
      - "Control Plane Node sin enlaces externos"
    answer: 0
    explain: "El Border Node actúa como puerta de entrada/salida del Fabric ejecutando LISP Proxy-xTR y BGP/L3 hacia la WAN, Data Center o firewalls."
  - q: "¿Cuál es la diferencia en SD-Access entre una Virtual Network (VN) y un Scalable Group Tag (SGT)?"
    options:
      - "VN provee macro-segmentación L3 completamente aislada (VRF/VNID distinta); SGT provee micro-segmentación basada en roles dentro de la misma VN"
      - "VN solo sirve para Wi-Fi y SGT solo para cableado"
      - "SGT separa tablas de enrutamiento completas y VN controla puertos TCP"
      - "Son sinónimos exactos en Catalyst Center"
    answer: 0
    explain: "Las Virtual Networks (VNs) aíslan tablas de rutas VRF (ej. Corp vs IoT vs Guest); dentro de cada VN, los SGT aplican reglas SGACL entre roles (Empleados vs Impresoras)."
---

## Para qué sirve este tema

Las redes campus tradicionales sufren tres limitaciones críticas: requieren configurar manualmente VLANs y Spanning Tree por edificio, atan la dirección IP del usuario a su ubicación física en un piso concreto y complican aplicar seguridad homogénea entre cableado y Wi-Fi. **Cisco SD-Access (*Software-Defined Access*)** transforma todo el campus en un único **Fabric L3 basado en estándares** automatizado por **Cisco Catalyst Center** y **Cisco ISE**, permitiendo movilidad total de IP sin bucles L2 y seguridad Zero-Trust independiente de la ubicación física.

## Los Cuatro Componentes Arquitectónicos de SD-Access

```text
   [ Cisco Catalyst Center (Orquestación, GUI, API) ] <=== pxGrid ===> [ Cisco ISE (802.1X, SGT, Políticas) ]
                              |
                (NETCONF / RESTCONF / SSH)
                              v
      +-----------------------------------------------+
      |           Control Plane Node (LISP MS/MR)     |
      +-----------------------------------------------+
         ^                                         ^
         | (LISP Map-Register / Map-Request)       |
[ Edge Node (VTEP) ] ====(Underlay IS-IS / VXLAN-GPO)====> [ Border Node ] ---> WAN / DC / Firewall
   |           |
 [PCs]   [Fabric APs]
```

1. **Underlay Network (Capa Física + IGP):** Enlaces puramente enrutados L3 entre Edge, Intermediate y Border sin Spanning Tree ni troncales VLAN entre pisos. Catalyst Center suele automatizar **LAN Automation** aprovisionando **IS-IS** con **MTU `9100` bytes** para alojar la encapsulación VXLAN sin fragmentar.
2. **Control Plane (LISP — RFC 6830):** Separa la identidad del dispositivo (**EID**, IP/MAC del host o SVI Anycast Gateway distribuida) de su ubicación física (**RLOC**, IP Loopback `/32` del Edge Node). En lugar de inundar ARPs o difundir rutas `/32` de cada host en BGP, cada Edge consulta bajo demanda al **Control Plane Node (Map-Server / Map-Resolver)** para saber detrás de qué Edge está el destino.
3. **Data Plane (VXLAN-GPO sobre UDP `4789`):** Encapsula las tramas de usuarios entre Edge y Border transportando el **VNID (Virtual Network ID)** y el **SGT (Scalable Group Tag)** de 16 bits nativamente sin requerir etiquetas Ethernet propietarias en nodos intermedios.
4. **Policy Plane (Cisco ISE + TrustSec):** **Macro-segmentación** por **Virtual Networks (VNs / VRFs)** aislando dominios (Corporativo, IoT/HVAC, Invitados) y **Micro-segmentación** por **SGT + SGACLs** dentro de cada VN (`SGT Empleados -> SGT Servidores`).

## Roles de Nodos dentro del Campus Fabric

| Rol en SD-Access | Responsabilidad Exacta | Características Técnicas |
| :--- | :--- | :--- |
| **Control Plane Node** | Mantiene la base de mapeo `EID-to-RLOC` (**LISP MS/MR**) | Responde consultas de ubicación; no transporta tráfico de datos salvo configuración dedicada |
| **Edge Node** | Donde se conectan usuarios, impresoras y APs Fabric (puerto acceso) | Ejecuta **802.1X/MAB** contra ISE, actúa como **Distributed Anycast Gateway** (`LISP xTR`) y encapsula **VXLAN** |
| **Border Node** | Conecta el Fabric hacia el exterior (WAN, Internet, Data Center, Firewall) | Ejecuta **LISP PxTR** e intercambia rutas con el exterior vía **eBGP/OSPF** por cada VRF (`Fusion Router` o Firewall) |
| **Intermediate Node** | Switches Core/Distribución en el camino físico entre Edge y Border | Solo ejecuta **IS-IS Underlay** y conmuta paquetes IP; no requiere saber LISP ni tener tablas de hosts |
| **Fabric-Enabled Wireless** | Catalyst 9800 WLC + APs en modo Fabric | Los APs encapsulan directamente tráfico de clientes en **VXLAN** hacia su Edge Node local (**Distributed Data Plane**), manteniendo el control CAPWAP centralizado en el WLC |

## Macro-Segmentación (VN) vs Micro-Segmentación (SGT) y Movilidad

En SD-Access, todos los switches **Edge** comparten exactamente la **misma dirección IP y MAC virtual (Anycast Gateway)** para una misma subred/VLAN de usuario (`10.20.0.1/24`). Si un empleado se desconecta en el Edificio A y se conecta en el Edificio C (o hace roaming Wi-Fi), conserva su misma dirección IP `10.20.0.55` y su mismo **SGT**: el nuevo Edge simplemente actualiza el registro `EID -> nuevo RLOC` en el Control Plane Node vía LISP sin cambiar subredes ni romper políticas TrustSec.

```cisco
! Concepto de configuracion generada por Catalyst Center en un Edge Node (LISP + VXLAN Anycast)
interface Loopback0
 description RLOC del Edge Node
 ip address 10.255.10.21 255.255.255.255
!
router lisp
 locator-table default
 instance-id 4099
  remote-rloc-probe on-route-change
  service ipv4
   eid-table vrf VN_CORP
   map-cache 0.0.0.0/0 map-request
   database-mapping 10.20.0.0/24 locator-set RLOC_LOCAL
```

## Errores comunes

- **Dejar la MTU de los enlaces Underlay en `1500` bytes:** La cabecera VXLAN-GPO añade `~50–54 bytes`; si los switches Intermediate no tienen MTU >= `9100`, aplicaciones SMB, TLS o túneles dentro del Fabric sufrirán fragmentación o caída silenciosa de paquetes grandes.
- **No integrar Catalyst Center con Cisco ISE mediante pxGrid/ERS antes de aprovisionar el Fabric:** Sin esta integración, Catalyst Center no puede empujar políticas SGT ni automatizar 802.1X/MAB en los puertos Edge.
- **Esperar que dos Virtual Networks (VNs) distintas se comuniquen directamente dentro del Fabric:** Las VNs están aisladas a nivel VRF; para comunicar tráfico inter-VN (por ejemplo, `IoT -> Corp`) debe salir por el **Border Node** hacia un **Firewall o Fusion Router** que inspeccione y permita explícitamente ese cruce.

## Checklist antes de avanzar

- [ ] Diferencio los 4 planos de SD-Access: **Underlay (IS-IS)**, **Control (LISP)**, **Data (VXLAN-GPO)** y **Policy (ISE SGT)**.
- [ ] Explico la función de **Control Plane Node**, **Edge Node**, **Border Node**, **Intermediate Node** y **Fabric Wireless**.
- [ ] Distingo **Macro-segmentación (VN/VRF)** frente a **Micro-segmentación (SGT/SGACL)**.
- [ ] Justifico la necesidad de **Anycast Gateway distribuido** y **MTU ampliada (`9100`)** en el Underlay.
