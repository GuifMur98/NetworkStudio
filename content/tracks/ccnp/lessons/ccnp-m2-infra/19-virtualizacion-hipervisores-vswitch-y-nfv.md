---
title: "Virtualización de Redes: Hipervisores, vSwitch, SR-IOV, NFV e IOx"
order: 19
duration: 40
objectives:
  - "Diferenciar hipervisores Tipo 1 y Tipo 2, conmutadores virtuales (vSwitch/vDS) y arquitecturas de virtualización de red."
  - "Evaluar técnicas de aceleración de plano de datos como SR-IOV, PCI Passthrough y DPDK frente a vNICs emuladas."
  - "Describir la arquitectura ETSI NFV (NFVi, VNF, MANO) y desplegar App Hosting / contenedores en Cisco IOS-XE (IOx)."
examTopics: ["ENCOR 2.1", "SPCOR 1.3"]
quiz:
  - q: "¿Cuál es la principal ventaja operativa de un hipervisor Tipo 1 (Bare-Metal) frente a un Tipo 2 en centros de datos y despliegues NFV?"
    options:
      - "Ejecuta directamente sobre el hardware físico sin un sistema operativo anfitrión intermedio, reduciendo latencia, sobrecarga de CPU y superficie de ataque."
      - "Permite ejecutar máquinas virtuales sin necesidad de soporte VT-x o AMD-V en el procesador."
      - "Elimina por completo la necesidad de asignar recursos de memoria RAM a las máquinas virtuales."
      - "Solo permite ejecutar contenedores Linux, pero no máquinas virtuales completas."
    answer: 0
    explain: "Un hipervisor Tipo 1 (ESXi, KVM, Hyper-V bare-metal) controla directamente CPU, memoria y NICs físicas, maximizando rendimiento y aislamiento para cargas críticas."
  - q: "¿Qué diferencia técnica existe entre un vSwitch estándar y SR-IOV (Single Root I/O Virtualization)?"
    options:
      - "SR-IOV divide una NIC física en múltiples Virtual Functions (VF) que se asignan directamente a cada VM sorteando la capa del hipervisor/vSwitch para lograr latencia casi nativa."
      - "SR-IOV requiere enviar todo el tráfico entre VMs hacia un switch físico Top-of-Rack antes de volver al servidor."
      - "Un vSwitch estándar solo funciona en hipervisores Tipo 2 de escritorio."
      - "SR-IOV permite ejecutar vMotion en caliente sin perder conectividad ni reconfigurar hardware."
    answer: 0
    explain: "Con SR-IOV, el controlador DMA y los anillos de paquetes de una Virtual Function van directo del hardware NIC a la VM, evitando la conmutación por software en el vSwitch."
  - q: "Dentro del marco arquitectónico ETSI NFV, ¿qué función cumple el VIM (Virtualized Infrastructure Manager) como OpenStack?"
    options:
      - "Administra y asigna los recursos físicos de cómputo, almacenamiento y red de la capa NFVi sobre los que corren las VNF."
      - "Actúa únicamente como protocolo de enrutamiento dinámico entre routers físicos de borde."
      - "Reemplaza el plano de control BGP dentro de una VNF Catalyst 8000v."
      - "Cifra automáticamente todo el tráfico de usuario entre sucursales mediante túneles IPsec."
    answer: 0
    explain: "El VIM (por ejemplo OpenStack o VMware vCloud Director) controla el ciclo de vida de los recursos NFVi (cómputo, hipervisores, redes virtuales y almacenamiento)."
  - q: "¿Qué tecnología de Cisco IOS-XE permite ejecutar aplicaciones Docker/OCI o agentes Python directamente dentro de un switch Catalyst 9000 o router Catalyst 8000?"
    options:
      - "Cisco IOx (Application Hosting Framework) mediante interfaces VirtualPortGroup y AppGigabitEthernet."
      - "Cisco VTPv3 en modo transparente."
      - "Spanning Tree MSTP con extensión BPDU Guard."
      - "BGP Flowspec sobre sesiones VPNv4."
    answer: 0
    explain: "Cisco IOx combina el entorno anfitrión IOS-XE con contenedores LXC/Docker aislados y conectividad a la red mediante interfaces VirtualPortGroup o AppGigabitEthernet."
---

## Para qué sirve este tema

Las redes modernas de campus, centros de datos y operadores han migrado funciones dedicadas (routers, firewalls, controladores inalámbricos y sondas) hacia plataformas virtualizadas sobre servidores x86 o contenedores embebidos en el propio equipo de red. Dominar cómo operan los **hipervisores**, los **vSwitch / vDS**, las técnicas de aceleración **SR-IOV / Passthrough**, la arquitectura **NFV** y **Cisco IOx** es clave en **ENCOR (350-401)** y **SPCOR (350-501)** para evitar cuellos de botella de CPU al desplegar appliances virtuales como **C8000v**, **ASAv** o **FTDv**.

## Hipervisores Tipo 1 vs Tipo 2 y Switching Virtual

Un **hipervisor** abstrae CPU, memoria, almacenamiento y tarjetas de red físicas para ejecutar múltiples máquinas virtuales (VMs) aisladas:

| Característica | Hipervisor Tipo 1 (*Bare-Metal*) | Hipervisor Tipo 2 (*Hosted*) |
| :--- | :--- | :--- |
| **Ejecución** | Directamente sobre el hardware físico del servidor. | Sobre un sistema operativo anfitrión (Windows, Linux, macOS). |
| **Ejemplos** | VMware ESXi, Linux KVM, Microsoft Hyper-V. | VMware Workstation, Oracle VirtualBox. |
| **Rendimiento E/S** | Muy baja latencia; estándar en producción y NFVi. | Mayor sobrecarga por doble planificación del kernel anfitrión. |
| **Uso típico** | Data Centers, uCPE en sucursales, clusters NFV. | Laboratorios de escritorio y desarrollo local. |

Para conectar interfaces virtuales (**vNIC**) con tarjetas físicas (**pNIC / uplinks**), el hipervisor utiliza conmutadores virtuales:
- **vSwitch Estándar (vSS):** Configurado localmente en cada servidor físico; obliga a replicar manualmente VLANs y *Port Groups* host por host.
- **vSphere Distributed Switch (vDS) / Open vSwitch (OVS):** Centraliza el plano de control (VLANs, LACP, QoS, NetFlow/IPFIX, ERSPAN) manteniendo el plano de datos distribuido en cada hipervisor, facilitando migraciones en vivo (*vMotion*).

Un vSwitch **no ejecuta Spanning Tree (STP)** porque implementa *Split Horizon*: el tráfico recibido por un *uplink* físico nunca se reenvía de salida por otro *uplink*, evitando bucles Layer 2 hacia los switches Top-of-Rack.

## Aceleración del Plano de Datos: vNIC, Passthrough, SR-IOV y DPDK

Cuando una VNF procesa millones de paquetes por segundo, conmutar cada trama por software dentro del vSwitch satura la CPU del servidor. Para resolverlo existen cuatro enfoques:

| Tecnología | Mecanismo | Ventaja principal | Limitación operativa |
| :--- | :--- | :--- | :--- |
| **vNIC Paravirtualizada (`vmxnet3`, `virtio-net`)** | Colas de memoria compartida optimizadas entre VM y vSwitch. | Compatible con *vMotion*, *snapshots* y políticas vDS. | Mayor uso de CPU del hipervisor bajo altas tasas de Mpps. |
| **PCI Passthrough** | Dedica una NIC PCIe física completa a una sola VM. | Rendimiento nativo sin capa hipervisor. | Impide compartir la NIC física y bloquea *vMotion*. |
| **SR-IOV** | Expone una *Physical Function* (PF) y múltiples *Virtual Functions* (VF) por hardware hacia distintas VMs. | Acceso DMA directo desde la VM al silicio NIC con latencia mínima. | Dificulta migración en vivo y omite reglas del vSwitch. |
| **DPDK** | *Poll-mode drivers* en espacio de usuario que evitan interrupciones del kernel. | Reenvío *line-rate* dentro de VNFs x86 (C8000v, OVS-DPDK). | Dedica núcleos CPU al 100 % (*busy polling*). |

### Arquitectura NFV (NFVi, VNF, MANO) y Cisco VNFs

El marco **ETSI NFV** desacopla el software de red del hardware propietario en tres bloques:
1. **NFVi (*NFV Infrastructure*):** Servidores x86 comerciales (*COTS*), almacenamiento, hipervisores (KVM/ESXi) y conmutación virtual (OVS-DPDK / SR-IOV).
2. **VNF (*Virtualized Network Functions*):** Appliances virtuales como **Cisco Catalyst 8000v** (router SD-WAN/IOS-XE), **ASAv** (firewall stateful), **FTDv** (NGFW Firepower) o **Catalyst 9800-CL** (WLC virtual).
3. **NFV MANO:** Orquestación compuesta por **VIM** (*Virtualized Infrastructure Manager*, ej. OpenStack), **VNFM** (gestión del ciclo de vida de VNFs) y **NFVO** (*NFV Orchestrator*, encadenamiento de servicios entre VNFs).

```text
+-------------------------------------------------------------------+
|  NFV MANO:  [ NFVO (Orquestador) ] <-> [ VNFM ] <-> [ VIM (OpenStack) ]
+-------------------------------------------------------------------+
       |                                                    |
+------v------------------- VNFs ---------------------------+-------+
|  [ Cisco C8000v ] ---> [ Cisco FTDv / ASAv ] ---> [ C9800-CL ]    |
+-------------------------------------------------------------------+
|  NFVi:  Hipervisor KVM / ESXi  |  OVS-DPDK / SR-IOV  |  x86 COTS  |
+-------------------------------------------------------------------+
```

## App Hosting y Contenedores en IOS-XE (Cisco IOx)

**Cisco IOx** permite ejecutar contenedores Linux (**Docker / OCI**) y entornos de automatización (**Guest Shell** con Python) directamente sobre routers ISR/Catalyst 8000 y switches Catalyst 9000. Al compartir el kernel Linux del equipo mediante *namespaces* y *cgroups*, un contenedor consume decenas de megabytes de RAM en lugar de gigabytes completos de una VM, conectándose a la red mediante **`AppGigabitEthernet`** (en Catalyst 9000) o **`VirtualPortGroup`** (en routers).

```text
configure terminal
iox
!
interface AppGigabitEthernet1/0/1
 switchport mode trunk
 switchport trunk allowed vlan 100
!
app-hosting appid sonda_telemetria
 app-vnic AppGigabitEthernet trunk
  vlan 100 guest-interface 0
   guest-ipaddress 10.100.0.50 netmask 255.255.255.0
 app-default-gateway 10.100.0.1 guest-interface 0
 name-server0 10.100.0.10
 start
end
```

Verificación en CLI IOS-XE:

```text
Switch# show iox-service
IOx service (CAF)              : Running
IOx service (IOxman)           : Running

Switch# show app-hosting list
App id                                   State
---------------------------------------------------------
sonda_telemetria                         RUNNING
```

## Errores comunes

- **Desplegar VNFs de alto caudal sin CPU pinning, alineación NUMA ni SR-IOV/DPDK:** Genera caídas de paquetes (*rx-ring drops*) cuando el hipervisor mueve hilos entre sockets CPU.
- **Activar `promiscuous mode` o `forged transmits` globalmente en un vDS:** Expone tráfico L2 entre VMs en el mismo host; solo debe habilitarse en Port Groups dedicados a sensores IDS/IPS.
- **Iniciar App Hosting en Catalyst 9000 sin almacenamiento SSD dedicado:** Escribir logs intensivos de contenedores sobre la flash interna degrada la plataforma; se recomienda módulo SSD externo/interno dedicado.
- **Crear puentes Linux dentro de una VM uniendo dos vNICs en el mismo Port Group:** Anula el *Split Horizon* del vSwitch y genera un bucle L2 hacia el switch físico.

## Checklist antes de avanzar

- [ ] Diferencio hipervisores Tipo 1 y Tipo 2, y explico por qué vSwitch/vDS prescinden de STP.
- [ ] Comparo vNIC paravirtualizada, PCI Passthrough, SR-IOV y DPDK en latencia y soporte de *vMotion*.
- [ ] Identifico los componentes ETSI NFV (**NFVi**, **VNF**, **VIM**, **VNFM**, **NFVO**) y las VNFs Cisco (**C8000v**, **ASAv**, **FTDv**).
- [ ] Despliego y verifico contenedores OCI con **Cisco IOx** (`iox`, `app-hosting`, `AppGigabitEthernet`, `show iox-service`).
