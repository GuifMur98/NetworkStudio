---
title: "IPv6 First-Hop Security (RA Guard) y Defensa en Profundidad (CoPP / uRPF)"
order: 6
duration: 45
objectives:
  - "Mitigar suplantación de Router Advertisements maliciosos en IPv6 mediante RA Guard y DHCPv6 Guard."
  - "Proteger el plano de control del router (Control Plane Policing — CoPP) frente a inundaciones ICMP/SSH/BGP."
  - "Aplicar Unicast Reverse Path Forwarding (uRPF) para frenar paquetes con IP origen falseada (IP Spoofing)."
examTopics: ["5.1", "5.4", "5.6", "5.7"]
lab: "lab-42-dhcpv6-slaac-ospfv3"
quiz:
  - q: "¿Qué ataque de Capa 2 en redes IPv6 impide directamente la función 'ipv6 nd raguard' aplicada en puertos de acceso?"
    options:
      - "Que un host no autorizado envíe ICMPv6 Router Advertisements haciéndose pasar por el gateway legítimo (Man-in-the-Middle)"
      - "Agotamiento de espacio NAT44"
      - "Fallo del protocolo DTP"
      - "Desincronización NTP"
    answer: 0
    explain: "RA Guard bloquea anuncios RA ilegítimos originados desde puertos de usuario final."
  - q: "¿Qué técnica protege específicamente la CPU del router limitando la tasa de tráfico destinado al propio equipo sin afectar el tráfico en tránsito?"
    options:
      - "Control Plane Policing (CoPP)"
      - "PortFast + BPDU Guard"
      - "NAT Overload"
      - "Split Horizon"
    answer: 0
    explain: "CoPP aplica políticas QoS sobre control-plane protegiendo la CPU del router."
  - q: "¿Cómo verifica uRPF Strict Mode si un paquete entrante tiene una IP origen legítima?"
    options:
      - "Comprueba en la tabla CEF/FIB que la mejor ruta hacia la IP origen salga exactamente por la misma interfaz donde ingresó el paquete"
      - "Consulta DNS inverso"
      - "Compara solo la MAC origen"
      - "Bloquea todo tráfico TCP 443"
    answer: 0
    explain: "En Strict Mode, si la mejor ruta de retorno apunta a una interfaz diferente, el paquete se descarta por spoofing; en enlaces asimétricos se usa Loose Mode."
  - q: "¿Por qué conviene desactivar 'ip http server', 'cdp run' hacia ISP y 'service pad' en routers expuestos?"
    options:
      - "Reduce la superficie de ataque y evita fuga de topología y servicios heredados innecesarios"
      - "Acelera el envío de tramas jumbo"
      - "Habilita DHCPv6 automático"
      - "Aumenta la memoria NVRAM"
    answer: 0
    explain: "Aplicar el principio de mínimo privilegio en plano de gestión cierra vectores administrativos y fuga de versiones IOS."
---
## Para qué sirve este tema

Los ataques modernos en redes empresariales explotan **anuncios RA falsos en IPv6**, **IP Spoofing en interfaces WAN** y **saturación de CPU del plano de control**. Este módulo eleva tu criterio defensivo a arquitectura en profundidad.

## 1. IPv6 First-Hop Security (FHS) en Capa 2

| Riesgo en Acceso IPv6 | Contramedida Switch | Rol Permitido |
| :--- | :--- | :--- |
| Rogue Router Advertisement (MITM) | `ipv6 nd raguard` | `device-role router` en uplink; `host` en acceso |
| Servidor DHCPv6 falso | `ipv6 dhcp guard` | Solo puertos confiables hacia servidor real |
| Spoofing Neighbor | `ipv6 snooping` / Source Guard | Inspección binding MAC-IPv6 |

```cisco
SW1(config)# ipv6 nd raguard policy POLICY_HOST
SW1(config-nd-raguard)# device-role host
SW1(config)# interface range GigabitEthernet0/1 - 20
SW1(config-if-range)# ipv6 nd raguard attach-policy POLICY_HOST
```

## 2. Anti-Spoofing con uRPF (Unicast Reverse Path Forwarding)

```cisco
! Modo estricto en enlace único hacia cliente o LAN
R1(config-if)# ip verify unicast source reachable-via rx

! Modo flexible (Loose) para enlaces BGP dual-ISP asimétricos
R1(config-if)# ip verify unicast source reachable-via any
```

## 3. Hardening de Plano de Gestión y CoPP

- Desactiva servicios innecesarios (`no ip http server`, `no service pad`, `no cdp enable` en enlaces WAN).
- Aplica `ip access-class <ACL> in` sobre `line vty 0 15` junto a `transport input ssh`.
- Segmenta tráfico de gestión y aplica **CoPP** (`service-policy input POLICY_COPP` bajo `control-plane`).

## Errores comunes

- Activar **uRPF Strict** en enlaces multi-homed con rutas asimétricas hacia dos ISPs, descartando tráfico legítimo.
- Adjuntar `raguard` con `device-role host` en el puerto trunk conectado al router gateway.

## Checklist antes de avanzar

- [ ] Diferenciar uRPF Strict (`rx`) vs Loose (`any`).
- [ ] Configurar RA Guard diferenciando puertos `host` vs uplinks `router`.
- [ ] Auditar puertos abiertos en el propio router con `show control-plane host open-ports`.
