---
title: "Redes definidas por software (SDN) y Cisco DNA Center"
order: 1
duration: 45
objectives:
  - "Diferenciar los tres planos de red tradicionales: Plano de Datos, Plano de Control y Plano de Gestión."
  - "Comprender la arquitectura de Redes Definidas por Software (SDN) y la separación del plano de control hacia controladores centralizados."
  - "Identificar las APIs Northbound (REST) y Southbound (OpenFlow, NETCONF, RESTCONF) y el rol de Cisco DNA Center / Catalyst Center."
examTopics: ["6.1", "6.2", "6.3"]
quiz:
  - q: "¿En qué plano de la arquitectura de red reside la lógica que toma decisiones de cómo se reenviarán los paquetes (como los protocolos de enrutamiento OSPF, EIGRP o STP)?"
    options:
      - "Plano de Control (Control Plane)"
      - "Plano de Datos (Data Plane / Forwarding Plane)"
      - "Plano de Gestión (Management Plane)"
      - "Plano de Aplicación"
    answer: 0
    explain: "El Plano de Control es el 'cerebro' de la red: decide las rutas y caminos mediante protocolos de enrutamiento y STP. El Plano de Datos solo ejecuta el reenvío físico de las tramas."
  - q: "¿Qué tipo de API comunica al Controlador SDN centralizado con los dispositivos físicos de infraestructura (routers, switches, APs) situados debajo de él?"
    options:
      - "Southbound APIs (Hacia el sur)"
      - "Northbound APIs (Hacia el norte)"
      - "Eastbound APIs"
      - "Frontside APIs"
    answer: 0
    explain: "Las Southbound APIs (como NETCONF, RESTCONF, OpenFlow o SNMP) miran 'hacia el sur' para comunicarse desde el controlador hacia la infraestructura física de red."
  - q: "¿Cuál es la función principal de las Northbound APIs en una arquitectura SDN?"
    options:
      - "Permitir que aplicaciones externas, scripts de automatización e interfaces de usuario consulten o programen la red a través del controlador."
      - "Conectar cables de fibra óptica entre switches del core."
      - "Actualizar la tabla ARP de las estaciones de trabajo."
      - "Proporcionar energía eléctrica mediante PoE."
    answer: 0
    explain: "Las Northbound APIs (típicamente APIs REST con JSON) miran 'hacia el norte', permitiendo que los desarrolladores y programas de orquestación interactúen con el controlador SDN."
  - q: "¿Cuál es la solución de controlador SDN empresarial de Cisco para redes de campus y sucursales (Cisco Digital Network Architecture)?"
    options:
      - "Cisco DNA Center (actualmente Cisco Catalyst Center)"
      - "Cisco ACI (Application Centric Infrastructure para Data Center)"
      - "Cisco SD-WAN vManage"
      - "Cisco Packet Tracer"
    answer: 0
    explain: "Cisco DNA Center (ahora Catalyst Center) es el controlador SDN insignia para redes empresariales de campus (Cisco DNA / SD-Access). Cisco ACI se orienta a Data Centers y vManage a redes SD-WAN."
---

## Para qué sirve este tema

Durante más de 30 años, las redes informáticas operaron bajo un modelo **descentralizado y distribuido**: cada switch y router individual poseía su propio "cerebro" (plano de control), requiriendo que los administradores configuraran manualmente dispositivo por dispositivo a través de la CLI. 

La revolución de las **Redes Definidas por Software (SDN - Software-Defined Networking)** separa el plano de control de los equipos físicos y lo centraliza en un software especializado denominado **Controlador SDN**. Esto permite programar, monitorear y automatizar redes corporativas completas en segundos mediante código y APIs.

## Los Tres Planos de Red

```text
[ Plano de Gestión (Management Plane) ] ---> SSH, Telnet, HTTPS, SNMP, Syslog (Acceso administrativo)
[ Plano de Control (Control Plane) ]     ---> OSPF, EIGRP, BGP, STP, ARP, LACP (Toma de decisiones)
[ Plano de Datos (Data Plane / FIB) ]    ---> Conmutación en hardware ASIC/TCAM a velocidad de cable
```

1. **Plano de Datos (Data Plane / Forwarding Plane)**: Es el "músculo" del equipo. Su única tarea es procesar las cabeceras de los paquetes entrantes, consultar la tabla FIB/MAC y conmutar el paquete hacia la interfaz de salida a velocidad de línea mediante chips especializados (**ASICs**).
2. **Plano de Control (Control Plane)**: Es el "cerebro". Ejecuta los protocolos de enrutamiento (OSPF, BGP) y árbol de expansión (STP) para poblar la tabla de rutas (RIB) y construir la tabla FIB que luego utilizará el plano de datos.
3. **Plano de Gestión (Management Plane)**: Es la interfaz a través de la cual los ingenieros humanos o scripts gestionan el dispositivo (conexiones SSH, sesión de consola, llamadas HTTPS o consultas SNMP).

## Arquitectura SDN: Centralización y APIs

En una red SDN, los dispositivos de infraestructura (switches y routers) se despojan de la toma de decisiones complejas del plano de control y se convierten en dispositivos de reenvío optimizados (*Forwarding Devices*). El plano de control se traslada a una entidad central: el **Controlador SDN**.

```text
       [ Aplicaciones de Negocio / Scripts Python / Dashboards Web ]
                                   │
                     ▲             ▼  Northbound APIs (REST / JSON)
       ══════════════════════════════════════════════════════════════
                      [ CONTROLADOR SDN CENTRALIZADO ]
                     (Cisco DNA Center / Cisco Catalyst Center)
       ══════════════════════════════════════════════════════════════
                     ▲             ▼  Southbound APIs (NETCONF, RESTCONF, OpenFlow)
                                   │
              ┌────────────────────┼────────────────────┐
              ▼                    ▼                    ▼
       [ Switch Acceso ]    [ Switch Distribución ] [ Router WAN ]
         (Data Plane)         (Data Plane)           (Data Plane)
```

### Tipos de APIs en SDN:
- **Northbound APIs (Hacia el Norte)**: Comunican al controlador con el mundo superior: herramientas de orquestación, scripts de Python, sistemas de tickets (ServiceNow) o portales web. Casi universalmente implementadas como **APIs REST** con intercambio de datos en formato **JSON**.
- **Southbound APIs (Hacia el Sur)**: Comunican al controlador con los dispositivos físicos subordinados. Ejemplos:
  - **OpenFlow**: Primer estándar abierto de SDN (IETF/ONF).
  - **NETCONF (RFC 6241)**: Protocolo basado en RPC y transporte SSH para configurar dispositivos usando modelos de datos **YANG** en XML.
  - **RESTCONF (RFC 8040)**: Versión ligera de NETCONF que opera sobre HTTPS y utiliza JSON o XML para interactuar con modelos YANG.
  - **Cisco OnePK, Telnet/SSH/SNMP**: Empleados por controladores de transición para controlar equipos heredados.

## Controladores SDN de Cisco

Cisco divide su estrategia de controladores según el entorno de red:

| Solución / Controlador | Dominio de red | Arquitectura / Fabric | Southbound principales |
| :--- | :--- | :--- | :--- |
| **Cisco DNA Center (Catalyst Center)** | Campus empresarial y sucursales | **Cisco SD-Access** (Underlay + VXLAN/LISP) | NETCONF, RESTCONF, SSH, SNMP |
| **Cisco APIC** | Data Center de alto rendimiento | **Cisco ACI** (Spine-Leaf + VXLAN/OpFlex) | OpFlex, protocolos internos ACI |
| **Cisco Catalyst SD-WAN (vManage)** | Red WAN corporativa (MPLS/Internet/LTE) | **Cisco SD-WAN** (vSmart + OMP + IPsec) | NETCONF sobre DTLS/TLS |

1. **Cisco DNA Center (Catalyst Center)**: Diseñado para redes de **Campus empresarial y oficinas**. Es la base de **Cisco SD-Access (Software-Defined Access)**, gestionando switches Catalyst 9000, routers ISR/Catalyst y APs Wi-Fi con políticas basadas en identidades (*Intent-Based Networking*).
2. **Cisco Application Policy Infrastructure Controller (APIC)**: Controlador central para **Data Centers** bajo la arquitectura **Cisco ACI** basada en topologías Spine-Leaf.
3. **Cisco Catalyst SD-WAN (vManage)**: Controlador para la **Red WAN de sucursales e Internet**, optimizando el enrutamiento dinámico sobre enlaces MPLS, 4G/5G y fibra pública según latencia, pérdida de paquetes y costo.

## Overlay vs Underlay en Cisco SD-Access

- **Red Underlay (Subyacente)**: La infraestructura física de cables, switches y routers interconectados típicamente mediante enrutamiento OSPF o IS-IS. Su único objetivo es proveer conectividad IP robusta de capa 3 entre todos los nodos físicos.
- **Red Overlay (Superpuesta)**: Red lógica virtualizada que corre por encima del underlay mediante túneles **VXLAN (Virtual Extensible LAN)** y plano de control **LISP (Locator/ID Separation Protocol)**. Permite transportar cualquier VLAN o política de seguridad de extremo a extremo sin necesidad de reconfigurar los switches intermedios.

## Errores comunes

- **Confundir Northbound APIs con Southbound APIs**: Recuerda la mnemotecnia visual: las aplicaciones y desarrolladores están "arriba" (Norte); los switches y cables están "abajo" (Sur). El controlador está en el centro.
- **Creer que en SDN los paquetes viajan al controlador**: El plano de datos nunca pasa por el controlador. Si un usuario envía un video de 1 GB, el tráfico fluye directamente entre los switches físicos a través de sus ASICs; el controlador solo programa las reglas iniciales de flujo.

## Checklist antes de avanzar

- [ ] Comprendo la diferencia entre Plano de Datos, Plano de Control y Plano de Gestión.
- [ ] Conozco las funciones de las Northbound APIs (REST/JSON) y Southbound APIs (NETCONF/RESTCONF/OpenFlow).
- [ ] Identifico el propósito de Cisco DNA Center (Catalyst Center), Cisco ACI y Cisco SD-WAN.
- [ ] Entiendo los conceptos de red Underlay (física) y red Overlay (túneles lógicos VXLAN).
