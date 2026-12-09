---
title: "Virtualización, cloud y arquitecturas WAN"
order: 7
duration: 35
objectives:
  - "Diferenciar hipervisores tipo 1 y tipo 2, máquinas virtuales y contenedores."
  - "Clasificar servicios cloud en IaaS, PaaS y SaaS y modelos de despliegue."
  - "Comparar MPLS, Metro Ethernet y VPN sobre Internet como opciones WAN."
examTopics: ["1.2", "1.11", "1.12"]
quiz:
  - q: "¿Qué es un hipervisor tipo 1?"
    options:
      - "Una aplicación instalada sobre Windows o macOS"
      - "Software que se ejecuta directamente sobre el hardware"
      - "Un contenedor de aplicaciones"
      - "Un switch virtual de capa 2"
    answer: 1
    explain: "El tipo 1 es bare-metal (ESXi, KVM, Hyper-V); el tipo 2 se instala sobre un sistema operativo anfitrión."
  - q: "¿Qué modelo cloud entrega una plataforma completa para desplegar código sin administrar el sistema operativo?"
    options:
      - "IaaS"
      - "PaaS"
      - "SaaS"
      - "On-premises"
    answer: 1
    explain: "PaaS ofrece runtime, middleware y escalamiento; el cliente se concentra en la aplicación."
  - q: "¿Qué tecnología WAN usa etiquetas para reenviar tráfico y separar clientes?"
    options:
      - "MPLS"
      - "STP"
      - "LACP"
      - "HSRP"
    answer: 0
    explain: "MPLS conmuta por etiquetas y permite L3VPN con VRFs para aislar clientes sobre la misma infraestructura."
  - q: "¿Cuál es una característica esencial del cloud según NIST?"
    options:
      - "Requiere hardware dedicado por cliente"
      - "Autoservicio bajo demanda y elasticidad rápida"
      - "Solo permite acceso desde la oficina"
      - "Siempre es más caro que on-premises"
    answer: 1
    explain: "El autoservicio, el acceso amplio, la agrupación de recursos, la elasticidad y el servicio medido son características NIST."
---

## Para qué sirve este tema

Las infraestructuras actuales combinan virtualización de servidores, servicios en la nube y redes **WAN** heterogéneas. Un ingeniero CCNA debe diferenciar hipervisores, máquinas virtuales y contenedores, clasificar las responsabilidades de **IaaS**, **PaaS** y **SaaS**, y comparar opciones WAN como **MPLS**, **Metro Ethernet** y **VPN sobre Internet**, integrando además alimentación **PoE** en switches de acceso.

## Virtualización: hipervisores, VMs y contenedores

Un **hipervisor** abstrae CPU, memoria, disco y red para ejecutar múltiples **máquinas virtuales (VM)** independientes sobre un único servidor físico:

- **Hipervisor Tipo 1 (bare-metal)**: Se instala directamente sobre el hardware sin sistema operativo anfitrión (**VMware ESXi**, **KVM**, **Hyper-V**). Ofrece menor latencia y alto rendimiento en centros de datos.
- **Hipervisor Tipo 2 (hosted)**: Se ejecuta como aplicación sobre Windows, Linux o macOS (**VirtualBox**, **VMware Workstation**). Resulta ideal para laboratorios locales.

Cada VM dispone de **vNICs** conectadas a un **vSwitch** (switch virtual) que enlaza con las tarjetas físicas del servidor mediante troncales 802.1Q, soportando **snapshots** y **migración en vivo** sin corte de servicio. En cambio, los **contenedores** (**Docker**) comparten el **kernel del host** y aíslan procesos y dependencias, logrando arranques en milisegundos y consumos muy inferiores.

| Criterio | Máquina Virtual (VM) | Contenedor |
| :--- | :--- | :--- |
| Kernel del SO | Propio en cada VM | Compartido con el host |
| Tamaño habitual | Varios GB | Decenas de MB |
| Arranque | Segundos a minutos | Milisegundos a segundos |
| Aislamiento | Hardware virtualizado | Aislamiento de procesos |
| Caso de uso | Sistemas operativos heterogéneos | Microservicios y CI/CD |

## Modelos de servicio y despliegue Cloud

El estándar **NIST** define la nube mediante cinco características: **autoservicio bajo demanda**, **acceso amplio por red**, **agrupación de recursos**, **elasticidad rápida** y **servicio medido**.

| Modelo | El cliente gestiona | El proveedor gestiona | Ejemplos |
| :--- | :--- | :--- | :--- |
| **IaaS** | SO, middleware, apps y datos | Virtualización, servidores, red, storage | AWS EC2, Azure VMs |
| **PaaS** | Código de aplicación y datos | SO, runtime, middleware y escalado | App Service, Heroku |
| **SaaS** | Configuración de usuarios y datos | Toda la pila completa | Microsoft 365, Webex |

Los modelos de despliegue comprenden nube **pública** (multicliente), **privada** (dedicada), **híbrida** (integración entre ambas) y **comunitaria** (organizaciones con intereses compartidos). La conectividad empresarial hacia cloud utiliza túneles **IPsec VPN** sobre Internet o enlaces dedicados privados (**Direct Connect**, **ExpressRoute**).

## Arquitecturas WAN y PoE en el acceso

Para interconectar sedes geográficas se evalúan coste, latencia y acuerdos **SLA**:

- **Leased line**: Circuito punto a punto exclusivo de latencia predecible y costo elevado.
- **Metro Ethernet**: Entrega Ethernet metropolitana desde decenas de Mbps hasta 100 Gbps.
- **MPLS (Multiprotocol Label Switching)**: Conmuta por etiquetas y aísla clientes en **L3VPN** con **VRFs**, garantizando **QoS** y **SLA**.
- **VPN sobre Internet y Broadband**: Fibra, cable o 5G cifrados con IPsec sitio a sitio; bajo coste sin SLA extremo a extremo.

```text
Sede A --- [CE] --- [PE] === Nube MPLS (Routers P, etiquetas y VRFs) === [PE] --- [CE] --- Sede B
```

En MPLS, **CE** (*Customer Edge*) es el router del cliente, **PE** (*Provider Edge*) separa VRFs en el borde del operador y **P** (*Provider*) conmuta etiquetas en el núcleo. En el campus, los switches de acceso entregan **PoE** por UTP (**802.3af** 15.4 W, **802.3at** 30 W y **802.3bt** 60/90 W):

```text
SW-Acceso# show power inline
Available:370.0(w)  Used:46.4(w)  Remaining:323.6(w)
Interface Admin  Oper       Power   Device              Class Max
--------- ------ ---------- ------- ------------------- ----- ----
Gi0/1     auto   on         15.4    AIR-AP2802I         4     30.0
Gi0/2     auto   on         31.0    C9120AXI-B          5     60.0
```

## NFV, Overlays VXLAN en Data Center y Presupuesto PoE en Campus

La virtualización moderna se extiende también a los propios dispositivos de red mediante **NFV (*Network Functions Virtualization*)**: routers virtuales (**CSR1000v / Catalyst 8000v**), firewalls (**ASAv / FortiGate-VM**) y controladores WLC virtuales ejecutan funciones L3–L7 como VMs o contenedores sobre servidores x86 estándar en lugar de requerir hardware dedicado por función.

En centros de datos multi-inquilino y campus **SD-Access**, los switches crean **redes Overlay sobre VXLAN** (*Virtual Extensible LAN*, RFC 7348): encapsulan tramas Ethernet L2 dentro de datagramas UDP (**puerto 4789**) con un identificador de segmento de **24 bits (VNI)** —ampliando el límite de `4,094` VLANs de 802.1Q hasta **16 millones de segmentos aislados**— entre puntos de terminación **VTEP** sobre un núcleo IP Underlay estándar.

### Comparativa Práctica: Conectividad WAN Tradicional vs SD-WAN Híbrida
- **MPLS Privado:** Garantiza baja latencia, jitter acotado y QoS extremo a extremo mediante SLA contractual, pero resulta costoso por Mbps y lento de aprovisionar.
- **SD-WAN Empresarial:** Combina múltiples transportes activos (MPLS + Fibra Internet + 5G/LTE) midiendo continuamente pérdida y latencia mediante sondas; mantiene túneles IPsec automáticos y conmuta aplicaciones críticas (VoIP/ERP) por el mejor enlace disponible en tiempo real.

### Control y Diagnóstico PoE en Puertos de Acceso Cisco IOS
En switches PoE, el puerto negocia potencia con el dispositivo alimentado (**PD**) mediante resistencia física IEEE o mensajes **CDP / LLDP-MED** (sin requerir configurar nada manualmente gracias al modo `auto`). Si necesitas reservar potencia fija o desactivar PoE en puertos hacia impresoras/servidores con fuente propia:

```cisco
SW-Acceso(config)# interface GigabitEthernet0/1
SW-Acceso(config-if)# power inline auto            ! Negociación IEEE/CDP dinámica (defecto)
SW-Acceso(config)# interface GigabitEthernet0/10
SW-Acceso(config-if)# power inline never          ! Deshabilita entrega eléctrica PoE en el puerto
```

## Errores comunes

- **Llamar cloud a cualquier VM local**: Sin autoservicio, elasticidad rápida y medición no cumple el modelo NIST.
- **Confundir IaaS con PaaS**: En PaaS el cliente no administra ni parchea el sistema operativo.
- **Creer que un contenedor tiene su propio kernel**: Comparte el kernel del sistema operativo anfitrión.
- **Esperar SLA garantizado en VPN sobre Internet**: El cifrado IPsec protege los datos pero no controla la congestión pública.
- **Ignorar el presupuesto PoE del switch**: Conectar demasiados APs o cámaras provoca apagados por falta de potencia.

## Checklist antes de avanzar

- [ ] Distingo hipervisores Tipo 1 (bare-metal) y Tipo 2 (hosted), además de vSwitch y vNIC.
- [ ] Comparo VMs y contenedores por kernel, tamaño, arranque y aislamiento.
- [ ] Clasifico IaaS, PaaS y SaaS junto a las cinco características NIST.
- [ ] Explico CE, PE y P en MPLS y lo comparo con Metro Ethernet e Internet VPN.
- [ ] Verifico consumo y presupuesto PoE (`802.3af/at/bt`) con `show power inline`.
