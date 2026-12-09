---
title: "Protocolos de descubrimiento: CDP y LLDP"
order: 5
duration: 35
objectives:
  - "Configurar y verificar Cisco Discovery Protocol (CDP) y Link Layer Discovery Protocol (LLDP)."
  - "Utilizar la información de vecinos para diagnosticar fallas de cableado y mapear topologías de red."
examTopics: ["2.5"]
lab: "lab-08-descubrimiento-cdp-lldp"
quiz:
  - q: "¿En qué capa del modelo OSI operan los protocolos CDP y LLDP?"
    options:
      - "Capa 2 (Enlace de datos)."
      - "Capa 3 (Red)."
      - "Capa 4 (Transporte)."
      - "Capa 7 (Aplicación)."
    answer: 0
    explain: "Operan en Capa 2; no requieren que los equipos compartan la misma subred IP ni que tengan IP configurada para descubrirse."
  - q: "¿Cuál es el comando global para habilitar LLDP en un switch o router Cisco?"
    options:
      - "lldp run"
      - "enable lldp"
      - "lldp enable"
      - "service lldp"
    answer: 0
    explain: "El comando de configuración global lldp run activa el proceso del protocolo LLDP en el equipo."
  - q: "¿Por qué motivo de seguridad se recomienda deshabilitar CDP y LLDP en puertos de acceso orientados a usuarios finales?"
    options:
      - "Porque transmiten en texto claro información sensible como modelo de equipo, versión de IOS, IPs y capacidades."
      - "Porque provocan bucles de conmutación de capa 2."
      - "Porque consumen el 50% del ancho de banda del puerto."
      - "Porque deshabilitan automáticamente el cortafuegos del router."
    answer: 0
    explain: "Un atacante conectado a un puerto con CDP/LLDP activo puede interceptar las tramas y conocer el sistema operativo, modelo y direccionamiento exacto."
  - q: "¿Qué comando muestra la dirección IP de gestión del equipo vecino en CDP?"
    options:
      - "show cdp neighbors detail"
      - "show cdp arp"
      - "show ip cdp"
      - "show cdp interface"
    answer: 0
    explain: "show cdp neighbors detail (o show cdp entry <nombre>) muestra la dirección de red IPv4/IPv6, versión de software y capacidades del vecino."
---

## Para qué sirve este tema

Al heredar una red empresarial sin planos actualizados o investigar un enlace caído en un armario de cableado, el ingeniero necesita descubrir con certeza qué dispositivo está conectado al otro extremo de cada cable. Los protocolos de descubrimiento de Capa 2 (**CDP** y **LLDP**) permiten mapear la topología puerto a puerto, conocer el modelo de hardware, versión de sistema operativo, dirección IP de administración y detectar errores de VLAN nativa o cableado cruzado sin depender de Capa 3 ni de conectividad IP previa.

## Comparativa técnica: CDP frente a LLDP

Ambos protocolos envían periódicamente anuncios multicast no enrutables en Capa 2 (`01:00:0c:cc:cc:cc` en CDP y `01:80:c2:00:00:0e` en LLDP), por lo que solo descubren vecinos conectados directamente en el mismo enlace:

| Característica | CDP (Cisco Discovery Protocol) | LLDP (Link Layer Discovery Protocol) |
| :--- | :--- | :--- |
| **Estándar** | Propietario de Cisco | Estándar abierto IEEE 802.1AB |
| **Estado predeterminado en IOS** | Habilitado globalmente y por interfaz | Deshabilitado por defecto |
| **Temporizador Hello / Holdtime** | `60 s` / `180 s` | `30 s` / `120 s` (TTL) |
| **Datos intercambiados (TLVs)** | Device ID, plataforma, versión IOS, IPs, puerto remoto, Native VLAN, dominio VTP, dúplex | Chassis ID, Port ID, System Name, capacidades, dirección de gestión, descripción |
| **Soporte VoIP y PoE** | Negociación nativa de Voice VLAN y PoE con teléfonos Cisco | Extensión **LLDP-MED** para teléfonos IP y PD multi-fabricante |

## Configuración granular y endurecimiento de seguridad

Dado que CDP y LLDP difunden en texto claro información sensible de reconocimiento (modelo exacto, versión de IOS vulnerable, IP de gestión y VLAN nativa), las guías de *hardening* recomiendan **deshabilitarlos en interfaces orientadas a usuarios finales, puertos hacia Internet (WAN) y redes no confiables**, manteniéndolos únicamente en enlaces internos entre equipos de infraestructura o puertos con teléfonos VoIP.

```text
! Control global y por interfaz de CDP
SW1(config)# cdp run
SW1(config)# interface GigabitEthernet0/1
SW1(config-if)# description Enlace WAN hacia ISP
SW1(config-if)# no cdp enable

! Habilitar LLDP globalmente y controlar transmisión/recepción por puerto
SW1(config)# lldp run
SW1(config)# interface GigabitEthernet0/2
SW1(config-if)# description Trunk hacia switch multi-vendor
SW1(config-if)# lldp transmit
SW1(config-if)# lldp receive

! Desactivar ambos en puertos de acceso hacia PCs sin teléfono
SW1(config)# interface range GigabitEthernet0/10 - 24
SW1(config-if-range)# no cdp enable
SW1(config-if-range)# no lldp transmit
SW1(config-if-range)# no lldp receive
```

Observa la granularidad de LLDP: mediante `lldp transmit` y `lldp receive` puedes permitir únicamente recibir información o únicamente enviarla, mientras que en Cisco IOS el comando global `no cdp run` desactiva el proceso por completo en todo el dispositivo.

## Diagnóstico de vecinos y verificación CLI

El comando resumido permite construir rápidamente el mapa físico de conexiones, mientras que la vista detallada extrae la IP de administración del vecino para conectarse por SSH:

```text
R1# show cdp neighbors
Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge
                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone

Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID
SW1.corp.local   Gig 0/0           142              S I   WS-C2960- Gig 0/1
R2.corp.local    Gig 0/1           165            R S I   ISR4321   Gig 0/0/0

R1# show cdp neighbors detail
-------------------------
Device ID: SW1.corp.local
Entry address(es):
  IP address: 10.10.99.2
Platform: cisco WS-C2960X-24PS-L,  Capabilities: Switch IGMP
Interface: GigabitEthernet0/0,  Port ID (outgoing port): GigabitEthernet0/1
Holdtime : 142 sec
Version : Cisco IOS Software, C2960X Software (C2960X-UNIVERSALK9-M), Version 15.2(7)E

R1# show lldp neighbors detail
R1# show cdp interface GigabitEthernet0/0
```

Interpretación clave:
- **Local Intrfce** indica el puerto en tu equipo local (`Gig 0/0`).
- **Port ID** indica el puerto exacto en el equipo vecino (`Gig 0/1`).
- **Holdtme** es la cuenta regresiva en segundos antes de expirar la entrada si dejan de llegar anuncios.
- **Native VLAN mismatch / Duplex mismatch**: CDP emite mensajes *syslog* automáticos si los extremos de un mismo enlace tienen configurada distinta VLAN nativa o distinto modo dúplex, convirtiéndose en un detector temprano de fallas L1/L2.

## Errores comunes

- **Esperar descubrir vecinos detrás de un router o hub/switch no administrable filtrado**: Ni CDP ni LLDP atraviesan saltos de Capa 3, y ciertos switches no administrables descartan tramas multicast reservadas `01:80:c2:00:00:0e`.
- **Olvidar `lldp run` antes de buscar vecinos LLDP**: A diferencia de CDP, LLDP viene apagado de fábrica en la mayoría de plataformas IOS y debe iniciarse globalmente.
- **Confundir `Local Intrfce` con `Port ID` al documentar**: Invertir ambas columnas genera diagramas erróneos cuando los puertos de parcheo no son simétricos.
- **Dejar CDP activo hacia el router del proveedor WAN**: Expone gratuitamente tu versión de IOS, IPs internas y arquitectura ante redes externas.

## Checklist antes de avanzar

- [ ] Diferencio CDP (propietario, activo por defecto, 60/180s) frente a LLDP (IEEE 802.1AB, 30/120s).
- [ ] Sé habilitar y restringir ambos protocolos de forma global y por interfaz (`no cdp enable`, `lldp transmit/receive`).
- [ ] Interpreto todas las columnas de `show cdp neighbors` y `show lldp neighbors`.
- [ ] Obtengo IPs de gestión y versión de software con `show cdp neighbors detail` y `show lldp neighbors detail`.
- [ ] Comprendo el rol de CDP y LLDP-MED en la asignación automática de Voice VLAN y potencia PoE.
