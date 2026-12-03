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
## Planos Separados en Cisco SD-WAN (Viptela / Catalyst SD-WAN)

Cisco SD-WAN desacopla por completo los cuatro planos operativos respecto al routing WAN tradicional:

| Plano | Componente | Función Principal | Conexiones |
| :--- | :--- | :--- | :--- |
| **Management** | **vManage** | Panel único NMS, Feature/Device Templates y API REST | DTLS/TLS hacia vSmart y Edges |
| **Orchestration** | **vBond** | Primer punto de contacto, descubrimiento NAT y autentificación | DTLS UDP 12346 |
| **Control** | **vSmart** | Cálculos de ruta centralizados, políticas e intercambio de llaves vía **OMP** | DTLS/TLS hacia Edges |
| **Data** | **vEdge / cEdge** | Reenvío IPsec directo entre **TLOCs** con medición continua **BFD** | IPsec/GRE entre Edge routers |

```cisco
system
 host-name VEDGE1
 system-ip 10.255.1.1
 site-id 10
 organization-name "NetworkStudio-SDWAN"
 vbond 172.30.1.10
vpn 0
 interface ge0/0
  ip address 172.30.2.10/24
  tunnel-interface
   color biz-internet
  no shutdown
```
