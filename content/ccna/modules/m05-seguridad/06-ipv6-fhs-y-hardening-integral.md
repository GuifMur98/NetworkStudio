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

Las redes modernas no solo deben protegerse frente a intrusos externos en el perímetro WAN, sino también contra ataques dentro del propio segmento de acceso LAN y contra inundaciones dirigidas al hardware del router. Los vectores más frecuentes explotan **anuncios Router Advertisement (RA) falsos en IPv6**, **suplantación de IP origen (IP Spoofing)** y **saturación de CPU en el plano de control**. Este módulo integra **IPv6 First-Hop Security (FHS)**, **uRPF** y **Control Plane Policing (CoPP)** bajo un enfoque de defensa en profundidad.

## 1. IPv6 First-Hop Security (FHS) en Capa 2

En una LAN IPv6 con SLAAC, un atacante conectado a un puerto de acceso puede transmitir mensajes ICMPv6 **Router Advertisement (Tipo 134)** con prioridad `High` o anunciar un prefijo inventado. Todos los hosts de la VLAN adoptarán al atacante como su Default Gateway (ataque **Man-in-the-Middle / Rogue RA**) o perderán conectividad por denegación de servicio. **IPv6 FHS** traslada la inteligencia de validación al switch de acceso de Capa 2:

| Riesgo en Acceso IPv6 | Contramedida Switch | Rol Puerto Usuario | Rol Puerto Uplink / Servidor |
| :--- | :--- | :--- | :--- |
| Rogue Router Advertisement (MITM) | `ipv6 nd raguard` | `device-role host` (bloquea RA) | `device-role router` (permite RA) |
| Servidor DHCPv6 falso (Advertise/Reply) | `ipv6 dhcp guard` | `device-role client` | `device-role server` |
| Spoofing Neighbor (NS/NA falsificados) | `ipv6 snooping` / Source Guard | Inspección dinámica MAC-IPv6 | Puerto confiable (`trust`) |

```cisco
! Configurar política RA Guard para usuarios y uplinks en switch Cisco IOS-XE / vIOS-L2
SW1(config)# ipv6 nd raguard policy POLICY_HOST
SW1(config-nd-raguard)# device-role host
SW1(config-nd-raguard)# exit

SW1(config)# ipv6 nd raguard policy POLICY_ROUTER
SW1(config-nd-raguard)# device-role router
SW1(config-nd-raguard)# exit

SW1(config)# interface range GigabitEthernet0/1 - 20
SW1(config-if-range)# ipv6 nd raguard attach-policy POLICY_HOST
SW1(config-if-range)# exit

SW1(config)# interface GigabitEthernet0/24
SW1(config-if)# ipv6 nd raguard attach-policy POLICY_ROUTER
```

## 2. Anti-Spoofing con uRPF (Unicast Reverse Path Forwarding)

El enrutamiento normal únicamente inspecciona la **IP de destino** de cada paquete. Un atacante puede enviar tráfico malicioso falsificando la **IP de origen** para lanzar ataques de amplificación DDoS o evadir rastreos. **uRPF** obliga al router a consultar su tabla **CEF/FIB** usando la **IP de origen** del paquete entrante:

- **uRPF Strict Mode (`rx`):** Verifica que la mejor ruta de retorno hacia la IP de origen salga **exactamente por la misma interfaz** donde llegó el paquete. Es ideal para interfaces hacia clientes finales o enlaces WAN *single-homed*, pero descarta tráfico válido si existe enrutamiento asimétrico.
- **uRPF Loose Mode (`any`):** Solo exige que la IP de origen exista en la tabla FIB (alcanzable por **cualquier** interfaz válida, descartando prefijos inexistentes o enrutados a `Null0`). Es el modo seguro para enlaces BGP *multi-homed* con rutas asimétricas entre múltiples ISPs.

```cisco
! Requiere Cisco Express Forwarding (ip cef) activo globalmente
R1(config)# ip cef

! Modo estricto en enlace único hacia cliente o LAN
R1(config)# interface GigabitEthernet0/1
R1(config-if)# ip verify unicast source reachable-via rx

! Modo flexible (Loose) para enlaces BGP dual-ISP asimétricos
R1(config)# interface GigabitEthernet0/0
R1(config-if)# ip verify unicast source reachable-via any
```

## 3. Hardening de Plano de Gestión y Control Plane Policing (CoPP)

El tráfico que atraviesa el router (**Data Plane**) se procesa en hardware ASIC/CEF, mientras que el tráfico destinado al propio router —como BGP, OSPF, SSH, SNMP o pings hacia sus IPs locales— sube a la CPU (**Control Plane**). **CoPP** aplica políticas QoS (`class-map` + `policy-map` con `police`) directamente sobre la interfaz virtual `control-plane` para limitar la tasa de paquetes hacia la CPU sin frenar el reenvío de datos de los usuarios.

```cisco
! Ejemplo de limitación de tráfico ICMP hacia la CPU del router mediante CoPP
R1(config)# ip access-list extended ACL_COPP_ICMP
R1(config-ext-nacl)# permit icmp any any
R1(config-ext-nacl)# exit

R1(config)# class-map match-all CM_COPP_ICMP
R1(config-cmap)# match access-group name ACL_COPP_ICMP
R1(config-cmap)# exit

R1(config)# policy-map PM_COPP
R1(config-pmap)# class CM_COPP_ICMP
R1(config-pmap-c)# police 64000 conform-action transmit exceed-action drop
R1(config-pmap-c)# exit

R1(config)# control-plane
R1(config-cp)# service-policy input PM_COPP
```

Complementa CoPP desactivando servicios innecesarios (`no ip http server`, `no service pad`, `no cdp enable` hacia proveedores externos), restringiendo `line vty 0 15` con `ip access-class ACL_MGMT in` y auditando periódicamente qué servicios escuchan en el propio equipo mediante `show control-plane host open-ports` y `show policy-map control-plane`.

## Errores comunes

- **Activar uRPF Strict (`rx`) en enlaces multi-homed con rutas asimétricas**: Si una respuesta o petición entra por el ISP-2 pero la mejor ruta hacia esa IP origen sale por el ISP-1, el router descartará tráfico legítimo silenciosamente.
- **Adjuntar `raguard` con `device-role host` en el puerto trunk hacia el router gateway**: Bloqueará los mensajes RA legítimos de toda la red, dejando sin prefijo ni puerta de enlace a los clientes IPv6.
- **Aplicar CoPP con `drop` por defecto en `class-default` sin clasificar protocolos de control**: Puede cortar sesiones BGP, OSPF, HSRP o SSH administrativos de forma inmediata.

## Checklist antes de avanzar

- [ ] Diferencio uRPF Strict (`rx`) frente a Loose (`any`) y sé qué tabla consulta (CEF/FIB).
- [ ] Configuro RA Guard y DHCPv6 Guard diferenciando puertos `host`/`client` frente a uplinks `router`/`server`.
- [ ] Entiendo cómo CoPP protege la CPU del plano de control mediante `service-policy input` en `control-plane`.
- [ ] Audito puertos abiertos y políticas de defensa con `show control-plane host open-ports` y `show ipv6 nd raguard policy`.
