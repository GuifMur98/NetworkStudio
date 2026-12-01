---
title: "CCNA Security · Firewalls Cisco: Zone-Based Policy Firewall (ZPF) y Cisco ASA"
order: 27
category: "Ciberseguridad"
description: "Guía técnica de seguridad perimetral en Cisco: arquitectura ZPF (Class-Map, Policy-Map, Zone-Pair) en IOS y configuración de interfaces, DMZ y NAT en Cisco ASA 9.x."
readTimeMinutes: 35
---

# Manual Técnico: Zone-Based Policy Firewall (ZPF) y Cisco ASA

## 1. Zone-Based Policy Firewall (ZPF) en Cisco IOS

A diferencia de las ACLs tradicionales sin estado, **ZPF** convierte a un router Cisco IOS en un **firewall Stateful (con inspección de estado)** organizado por zonas de seguridad (`INSIDE`, `OUTSIDE`, `DMZ`).

### Reglas Fundamentales de ZPF:
1. El tráfico entre interfaces de la **misma zona** está permitido por defecto.
2. El tráfico entre **zonas distintas** está bloqueado por defecto a menos que exista un `zone-pair` explícito.
3. No se puede mezclar una interfaz perteneciente a una zona con una interfaz sin zona.

### Flujo de Configuración en 4 Pasos (C3PL):
```cisco
! 1. Definir qué tráfico se inspeccionará (Class-Map)
class-map type inspect match-any CM-TRAFICO-SALIDA
 match protocol tcp
 match protocol udp
 match protocol icmp

! 2. Definir la acción stateful (Policy-Map)
policy-map type inspect PM-IN-TO-OUT
 class type inspect CM-TRAFICO-SALIDA
  inspect
 class class-default
  drop log

! 3. Crear Zonas y asignar interfaces
zone security ZONA-INSIDE
zone security ZONA-OUTSIDE

interface GigabitEthernet0/0
 zone-member security ZONA-INSIDE
interface GigabitEthernet0/1
 zone-member security ZONA-OUTSIDE

! 4. Enlazar las zonas con el Policy-Map (Zone-Pair)
zone-pair security ZP-IN-OUT source ZONA-INSIDE destination ZONA-OUTSIDE
 service-policy type inspect PM-IN-TO-OUT
```

---

## 2. Cisco ASA: Niveles de Seguridad, DMZ y NAT

En un firewall dedicado **Cisco ASA** (`asav`), cada interfaz posee un **Security Level** de `0` (menos confiable, `outside`) a `100` (más confiable, `inside`):
- Por defecto, el tráfico de un nivel **mayor a menor** (ej. `inside 100` → `outside 0` o `dmz 50`) está **permitido**, sujeto a inspección stateful para el retorno.
- El tráfico de un nivel **menor a mayor** (ej. `outside 0` → `dmz 50`) está **bloqueado por defecto** y requiere explícitamente una `access-list` aplicada con `access-group`.

```cisco
! Configuración de interfaces en Cisco ASA
interface GigabitEthernet0/0
 nameif outside
 security-level 0
 ip address 203.0.113.2 255.255.255.252
 no shutdown

interface GigabitEthernet0/1
 nameif inside
 security-level 100
 ip address 192.168.10.1 255.255.255.0
 no shutdown

interface GigabitEthernet0/2
 nameif dmz
 security-level 50
 ip address 172.16.50.1 255.255.255.0
 no shutdown

! NAT Dinámico (PAT) de Inside hacia Outside
object network OBJ-LAN-INSIDE
 subnet 192.168.10.0 255.255.255.0
 nat (inside,outside) dynamic interface

! Inspección ICMP para permitir ping a través del ASA
policy-map global_policy
 class inspection_default
  inspect icmp
```

---

## 3. Comandos de Verificación

```cisco
! En IOS ZPF:
Router# show policy-map type inspect zone-pair sessions
Router# show zone security

! En Cisco ASA:
ASA# show xlate
ASA# show conn
ASA# show access-list
```
