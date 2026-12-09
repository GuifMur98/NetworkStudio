---
title: "Cisco ACI (Application Centric Infrastructure): Fabric, APIC, Tenants, EPG y Contratos"
order: 17
duration: 55
objectives:
  - "Explicar la arquitectura física Spine-Leaf de Cisco ACI sobre Nexus 9000 y el rol del clúster controlador APIC."
  - "Diferenciar el plano de control Overlay de ACI (COOP, MP-BGP EVPN, IS-IS Underlay) frente a redes Nexus tradicionales NX-OS."
  - "Modelar correctamente la jerarquía lógica de políticas: Tenant, VRF, Bridge Domain (BD), Application Profile, EPG y Contracts (Whitelist)."
examTopics: ["ENCOR 1.2", "ENCOR 1.4"]
quiz:
  - q: "En el modelo lógico de Cisco ACI, ¿cuál es el comportamiento por defecto entre dos Endpoint Groups (EPGs) distintos dentro del mismo Bridge Domain o VRF?"
    options:
      - "Todo el tráfico entre dos EPGs distintos está denegado por defecto (modelo Whitelist); se requiere explícitamente un Contract (Provider/Consumer) para permitir comunicación"
      - "Todo el tráfico está permitido libremente por defecto sin contratos"
      - "El tráfico pasa únicamente si tienen la misma VLAN nativa"
      - "Los EPGs solo enrutan mediante RIPv2"
    answer: 0
    explain: "ACI implementa seguridad Zero-Trust / Whitelist entre EPGs: los endpoints dentro del mismo EPG se comunican libremente, pero entre EPGs distintos todo está bloqueado hasta aplicar un Contract."
  - q: "¿Cuál es la función del clúster APIC (Application Policy Infrastructure Controller) en Cisco ACI?"
    options:
      - "Actúa como punto central de automatización y política declarativa; si todos los APICs caen temporalmente, el plano de datos y control del Fabric Spine-Leaf sigue funcionando"
      - "Reenvía en línea el 100 % de los paquetes de datos de los servidores"
      - "Reemplaza a todos los switches Leaf físicamente"
      - "Ejecuta Spanning Tree 802.1D entre Spines"
    answer: 0
    explain: "El plano de datos (paquetes de aplicaciones) nunca cruza el APIC; el APIC únicamente compila y empuja políticas hacia los switches Nexus 9000 Leaf/Spine."
  - q: "¿Qué protocolo interno utilizan los switches Spine en Cisco ACI para mantener la base de datos distribuida de ubicación de todos los endpoints del Fabric?"
    options:
      - "COOP (Council of Oracle Protocol), apoyado en IS-IS en el Underlay y MP-BGP para rutas externas L3Out"
      - "OSPF Área 0 únicamente"
      - "VTP Server y DTP"
      - "RIPng sobre UDP 521"
    answer: 0
    explain: "IS-IS construye la conectividad entre VTEPs Spine-Leaf, los Leaf informan sus endpoints a los Spine vía COOP y MP-BGP distribuye prefijos externos desde Border Leafs."
  - q: "En un diseño Cisco ACI, ¿qué objeto lógico equivale a un dominio de broadcast L2 / contenedor de subredes (Anycast Gateway SVI distribuido)?"
    options:
      - "Bridge Domain (BD)"
      - "L3Out"
      - "Contract Filter"
      - "Application Profile"
    answer: 0
    explain: "Un Bridge Domain (BD) define el dominio de reenvío L2 (inundación ARP opcional, subred SVI Anycast Gateway) y pertenece exactamente a una VRF."
---

## Para qué sirve este tema

Mientras **NX-OS tradicional con VXLAN EVPN** mantiene una gestión switch por switch (o vía NDFC), **Cisco ACI (*Application Centric Infrastructure*)** convierte todo el Data Center Spine-Leaf de switches **Nexus 9000** en un único sistema lógico automatizado gobernado por políticas de aplicación desde el controlador **APIC**. ACI aparece explícitamente en **CCNP ENCOR (`350-401`)** como pilar de arquitecturas SDN de centro de datos basadas en modelo **Whitelist**.

## Arquitectura Física: Fabric Spine-Leaf, APIC y Plano de Control

En el plano físico, Cisco ACI exige topología estricta **Clos Spine-Leaf** sobre switches **Cisco Nexus 9000 en modo ACI** conectados a enlaces de `40G/100G/400G`, junto con un clúster redundante de controladores **APIC** (mínimo 3 nodos físicos o virtuales conectados a distintos switches Leaf):

```text
                      [ Clúster APIC (Políticas, REST API, GUI, GUI/Terraform) ]
                                            | (Solo Control Out-of-Band)
                 +--------------------------+--------------------------+
                 v                                                     v
           [ SPINE-1 (COOP DB) ]                                 [ SPINE-2 (COOP DB) ]
            /        |        \                                   /        |        \
    [ LEAF-1 ]  [ LEAF-2 ]  [ BORDER-LEAF (L3Out / BGP / OSPF) ]  [ LEAF-3 ] ...
      |    |                    |
   [VMware/BareMetal]       [WAN / Core / Firewall]
```

### Protocolos Internos Automáticos del Fabric ACI
Apenas conectas los cables y descubres los nodos vía **LLDP + DHCP interno** desde el APIC, el Fabric configura automáticamente (sin intervención CLI manual):
1. **IS-IS en el Underlay:** Proporciona alcanzabilidad rápida ECMP entre las direcciones **TEP (*Tunnel Endpoint* / VTEP)** de todos los Leaf y Spine.
2. **VXLAN Propietario (iVXLAN):** Encapsula todo el tráfico dentro del Fabric transportando el **Class ID (`pcTag`) del EPG origen** directamente en la cabecera VXLAN para aplicar reglas de seguridad en hardware a velocidad de línea.
3. **COOP (*Council of Oracle Protocol*):** Los Leaf registran las MAC/IP descubiertas localmente hacia los **Spine Proxy** vía COOP, evitando inundar tráfico desconocido por todo el Data Center.
4. **MP-BGP:** Distribuye prefijos IP externos recibidos desde los **Border Leafs (`L3Out`)** hacia el resto de los Leaf del Fabric.

## El Modelo Lógico de Objetos en Cisco ACI

Todo diseño en Cisco ACI sigue una jerarquía estricta de objetos modelo de datos gestionables por GUI, CLI, REST API (XML/JSON) o Terraform:

```text
[ Tenant (ej. PROD_CORP / common / infra / mgmt) ]
   ├── [ VRF (Contexto de enrutamiento L3 privado) ]
   │      └── [ Bridge Domain (BD) + Subred Anycast Gateway (ej. 10.10.10.1/24) ]
   │
   ├── [ Application Profile (ej. APP_TIENDA_WEB) ]
   │      ├── [ EPG_WEB ] <--- (Contract: HTTPS TCP/443) ---> [ EPG_APP ]
   │      └── [ EPG_DB  ] <--- (Contract: SQL TCP/3306)  <--- [ EPG_APP ]
   │
   └── [ L3Out (OSPF / BGP / Estático hacia WAN o Firewalls externos) ]
```

| Objeto Lógico ACI | Equivalente Conceptual en Redes Clásicas | Rol Clave |
| :--- | :--- | :--- |
| **Tenant** | Contenedor lógico multi-inquilino completo | Aísla recursos, políticas y administración (ej. `common` comparte servicios globales como DNS/NTP/AD) |
| **VRF** | Tabla de enrutamiento virtual L3 (`vrf definition`) | Permite IPs solapadas entre Tenants o entornos (`Dev` vs `Prod`) |
| **Bridge Domain (BD)** | Contenedor L2 + SVI Anycast Gateway distribuida | Define comportamiento ARP (*Hardware Proxy* vs *Flood*) y aloja las subredes IP (`Gateway`) |
| **EPG (*Endpoint Group*)** | Agrupación lógica de servidores/VMs con igual política | Se asigna por puerto/VLAN (`encap`), Port-Channel o dinámicamente desde VMware vCenter (**VMM Integration**) |
| **Contract (Subject + Filter)** | ACL Stateful / Firewall de Whitelist entre EPGs | Define dirección (`Provider` ofrece el servicio, `Consumer` lo consume) y puertos TCP/UDP permitidos |
| **L3Out** | Interfaz enrutada o SVI en Border Leaf | Conecta el Fabric ACI con routers WAN (`OSPF`/`BGP`/`EIGRP`) y firewalls externos |

## Integración VMM y Automatización REST API / Object Model

Mediante **VMM Integration** (*Virtual Machine Manager* para VMware vCenter, OpenStack o Kubernetes CNI), APIC crea automáticamente los Port-Groups en el Virtual Distributed Switch (**vDS**), asigna VLANs dinámicas del Pool sin errores humanos y mueve políticas de seguridad en tiempo real durante un *vMotion*.

Además, cada clic en APIC se traduce a una operación **REST API** sobre el árbol de objetos administrados (**MIT — Management Information Tree**):

```json
{
  "fvTenant": {
    "attributes": {
      "name": "TENANT_FINANZAS",
      "descr": "Inquilino de aplicaciones financieras"
    },
    "children": [
      {
        "fvCtx": {
          "attributes": { "name": "VRF_FINANZAS" }
        }
      }
    ]
  }
}
```

## Errores comunes

- **Desplegar políticas en producción olvidando asociar el `Bridge Domain` a un `L3Out` y marcar la subred del BD como `Advertised Externally`:** Los endpoints dentro de ACI se comunicarán entre sí, pero el Border Leaf jamás anunciará su subred por BGP/OSPF hacia Internet o la WAN.
- **Olvidar el `Contract` entre dos EPGs creyendo que "están en el mismo Bridge Domain":** En ACI, pertenecer al mismo BD/VRF no otorga permiso entre EPGs distintos; por defecto todo tráfico inter-EPG se descarta silenciosamente (`Contract Drop`).
- **Habilitar modo *vzAny* o contratos `permit ip any any` globales en producción:** Anula el valor de microsegmentación Whitelist de ACI exponiendo todas las bases de datos y servidores a movimientos laterales.

## Checklist antes de avanzar

- [ ] Explico cómo operan en ACI el plano de control (**APIC** + **IS-IS** + **COOP** + **MP-BGP**) y el plano de datos (**iVXLAN** con `pcTag`).
- [ ] Ordeno la jerarquía **Tenant → VRF → Bridge Domain → Application Profile → EPG**.
- [ ] Diseño **Contracts** (*Provider* vs *Consumer* + *Filters*) bajo modelo **Whitelist (Zero-Trust)**.
- [ ] Distingo el propósito de **Border Leaf (`L3Out`)** y la integración automática **VMM** con hipervisores.
