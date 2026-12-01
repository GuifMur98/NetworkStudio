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

Cuando un ingeniero de redes llega a una empresa nueva o atiende un incidente de caída de red, rara vez cuenta con diagramas topológicos actualizados. Los **protocolos de descubrimiento de vecinos de Capa 2** son la herramienta fundamental para descubrir la infraestructura conectada equipo por equipo.

Permiten identificar qué switch está conectado al puerto Gi0/0 de nuestro router, qué puerto remoto se utilizó, qué modelo de hardware es, qué versión de software ejecuta y cuál es su dirección IP de administración, todo sin necesidad de consultar documentación previa.

## Comparativa: CDP vs LLDP

| Característica | CDP (Cisco Discovery Protocol) | LLDP (Link Layer Discovery Protocol) |
|---|---|---|
| Estatus | Propietario de Cisco | Estándar abierto IEEE 802.1AB |
| Estado por defecto | Habilitado globalmente en equipos Cisco | Generalmente deshabilitado en Cisco |
| Temporizadores por defecto | Hello: 60 seg / Holdtime: 180 seg | Hello: 30 seg / Holdtime: 120 seg |
| Información provista | Hostname, IPs, plataforma, capacidades, puerto remoto, VTP domain, Native VLAN | Chasis ID, Port ID, capacidades, nombre del sistema, descripción de puerto |
| Extensiones | Integración con teléfonos IP de Cisco | LLDP-MED (Media Endpoint Discovery para VoIP/PoE) |

## Configuración y Control

### Configuración de CDP

```text
! Habilitar o deshabilitar globalmente
Router(config)# cdp run
Router(config)# no cdp run

! Deshabilitar en un puerto específico (ej. puerto hacia Internet o PC de usuario)
Router(config)# interface GigabitEthernet0/1
Router(config-if)# no cdp enable
```

### Configuración de LLDP

```text
! Habilitar LLDP globalmente
Switch(config)# lldp run

! Control granular por interfaz
Switch(config)# interface GigabitEthernet0/0
Switch(config-if)# lldp transmit
Switch(config-if)# lldp receive
```

## Interpretación de Comandos de Diagnóstico

### Salida de `show cdp neighbors`

```text
Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge
                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone

Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID
SW1.cisco.com    Gig 0/0           142              S I   WS-C2960- Gig 0/1
R2               Gig 0/1           165            R S I   C1100-8P  Gig 0/0
```

- **Device ID**: Nombre del equipo vecino.
- **Local Intrfce**: El puerto de *nuestro* equipo donde está conectado el cable.
- **Capability**: `R` (Router), `S` (Switch).
- **Platform**: Modelo del equipo de Cisco.
- **Port ID**: El puerto del *equipo vecino* donde se insertó el cable.

Para obtener la dirección IP del vecino:
```text
Router# show cdp neighbors detail
```

## Errores comunes

- **Esperar ver vecinos detrás de un switch no administrable**: CDP y LLDP no son enrutables ni cruzan bridges que descarten tramas de multicast de capa 2 (`01:00:0c:cc:cc:cc` para CDP y `01:80:c2:00:00:0e` para LLDP).
- **Olvidar encender la interfaz**: Si la interfaz física está en `down`, no emitirá ni recibirá tramas de descubrimiento.
- **Dejar CDP activo hacia proveedores de Internet (WAN)**: Anuncia tu infraestructura al proveedor innecesariamente.

## Checklist antes de avanzar

- [ ] Sé cómo interpretar las columnas de `show cdp neighbors` y `show lldp neighbors`.
- [ ] Conozco el comando `show cdp neighbors detail` para obtener direcciones IP de gestión.
- [ ] Sé habilitar y deshabilitar CDP y LLDP de forma global y por interfaz.
- [ ] Comprendo el concepto de LLDP-MED para aprovisionamiento de teléfonos VoIP y PoE.
