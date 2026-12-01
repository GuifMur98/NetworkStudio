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

## Virtualización

Un **hipervisor** abstrae CPU, memoria, disco y red para ejecutar varias **máquinas virtuales (VM)**
sobre un host físico. Cada VM tiene hardware virtual y un sistema operativo invitado independiente.

- **Tipo 1 (bare-metal)**: se ejecuta directamente sobre el hardware. Ejemplos: VMware ESXi, KVM,
  Microsoft Hyper-V. Menor overhead, usado en servidores y cloud.
- **Tipo 2 (hosted)**: se instala sobre un SO anfitrión. Ejemplos: VirtualBox, VMware Workstation.
  Cómodo para laboratorios y escritorios.

Componentes habituales:

- **vCPU, vRAM, vDisk**: recursos virtuales asignados a la VM.
- **vSwitch**: switch virtual que conecta vNICs entre sí y con la red física.
- **vNIC**: NIC virtual con su propia MAC.
- **Snapshots**: captura del estado del disco para revertir cambios.
- **Migración en vivo**: mover una VM entre hosts sin apagarla (vMotion, live migration).

Los **contenedores** comparten el kernel del host y aíslan procesos. Son más livianos y arrancan más
rápido que una VM, pero no ejecutan un kernel distinto. Docker es el ejemplo más común.

| Criterio | VM | Contenedor |
|---|---|---|
| Kernel | Propio | Compartido con el host |
| Peso | GB | MB |
| Arranque | Segundos/minutos | Milisegundos/segundos |
| Aislamiento | Fuerte, hardware virtual | A nivel de proceso |
| Caso de uso | SO distintos, labs | Microservicios, apps |

## Cloud computing

El modelo NIST define cinco características: **autoservicio bajo demanda**, **acceso amplio por
red**, **agrupación de recursos**, **elasticidad rápida** y **servicio medido**. No todo lo que está
virtualizado es cloud: falta el autoservicio y la elasticidad.

Modelos de servicio:

| Modelo | El cliente gestiona | El proveedor gestiona | Ejemplo |
|---|---|---|---|
| IaaS | SO, middleware, apps, datos | Virtualización, servidores, red, storage | VM en AWS EC2 |
| PaaS | Apps y datos | SO, runtime, middleware | App Service, Heroku |
| SaaS | Solo configuración y datos | Toda la pila | Microsoft 365, Webex |

Modelos de despliegue: **privado** (un cliente), **público** (multicliente), **híbrido** (mezcla con
orquestación) y **comunitario** (varias organizaciones con intereses comunes).

La conectividad hacia cloud puede ser por Internet con VPN, por un **private WAN** contratado al
proveedor, o por interconexión dedicada (Direct Connect, ExpressRoute).

## Arquitecturas WAN

- **Leased line**: circuito dedicado punto a punto. Latencia predecible, costo alto.
- **Metro Ethernet**: el proveedor entrega Ethernet en la ciudad o región; velocidades desde 10 Mbps
  hasta 10 Gbps o más.
- **MPLS**: el proveedor conmuta por etiquetas. Soporta L3VPN con VRFs, QoS y SLA. El cliente ve una
  red IP privada entre sedes; no ve la nube MPLS.
- **Internet VPN**: IPsec sitio a sitio o DMVPN sobre Internet. Barato y flexible, sin SLA de extremo
  a extremo.
- **Broadband**: fibra, cable, DSL o 5G para sucursales pequeñas; se combina con VPN.

```text
Sede A --- CE --- PE === MPLS === PE --- CE --- Sede B
                 (nube del proveedor, etiquetas y VRFs)
```

En MPLS, **CE** es el router del cliente, **PE** el router del proveedor y **P** un router interno
del proveedor.

## Diseño de campus y PoE

Las arquitecturas de campus ya vistas (dos niveles, tres niveles, spine-leaf) se eligen por tamaño,
presupuesto y requisitos de redundancia. En el acceso, **PoE** alimenta APs, cámaras y teléfonos:
802.3af hasta 15.4 W, 802.3at hasta 30 W y 802.3bt hasta 60/90 W. Verifica el presupuesto de energía
del switch antes de conectar muchos dispositivos.

## Errores comunes

- Llamar “cloud” a cualquier VM local sin autoservicio ni elasticidad.
- Confundir PaaS con IaaS: en PaaS no administras el sistema operativo.
- Creer que un contenedor tiene su propio kernel.
- Asumir que una VPN sobre Internet garantiza el mismo SLA que MPLS.
- Ignorar el presupuesto PoE y sobrecargar el switch.

## Checklist antes de avanzar

- [ ] Distingo hipervisor tipo 1 y tipo 2.
- [ ] Comparo VM y contenedor por kernel, peso y aislamiento.
- [ ] Clasifico IaaS, PaaS y SaaS con ejemplos.
- [ ] Nombro las cinco características NIST.
- [ ] Comparo MPLS, Metro Ethernet e Internet VPN.
