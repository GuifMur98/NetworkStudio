---
title: "Firewalls Empresariales: Zone-Based Firewall (IOS) vs Cisco ASA vs FortiGate"
order: 4
duration: 50
objectives:
  - "Configurar Cisco IOS Zone-Based Policy Firewall (ZPF) usando Class-Maps, Policy-Maps type inspect y Zone-Pairs."
  - "Comprender el modelo de Security-Levels (0–100) y Object NAT en Cisco ASAv."
  - "Comparar casos de uso y sintaxis entre IOS ZPF, Cisco ASAv y FortiGate NGFW."
examTopics: ["SEC-4.1", "SEC-4.2"]
lab: "sec-24-zpf-dmz-selfzone"
quiz:
  - q: "En Cisco IOS Zone-Based Firewall (ZPF), ¿qué ocurre por defecto cuando dos interfaces pertenecen a distintas zonas (ej. LAN y WAN) sin existir un zone-pair entre ellas?"
    options:
      - "Todo tráfico entre zonas diferentes se bloquea por defecto"
      - "Todo tráfico se permite hasta crear una ACL deny"
      - "Se aplica NAT automáticamente"
      - "Las interfaces cambian a modo bridge"
    answer: 0
    explain: "ZPF adopta un enfoque deny-by-default entre zonas distintas; únicamente interfaces dentro de la misma zona o pertenecientes a la zona especial 'self' tienen permisos predeterminados."
  - q: "En Cisco ASA clásico sin ACL explícita, ¿qué regla predeterminada rige entre una interfaz 'inside' (security-level 100) y 'outside' (security-level 0)?"
    options:
      - "Se permite iniciar tráfico de mayor a menor security-level (inside -> outside) creando estado de retorno, y se bloquea de menor a mayor (outside -> inside)"
      - "Se bloquea todo incluso de inside a outside"
      - "Se permite todo tráfico desde Internet (0) hacia LAN (100)"
      - "Ambos niveles deben valer 50 para comunicarse"
    answer: 0
    explain: "En ASA, el flujo saliente de alto hacia bajo security-level está permitido por defecto (con inspección de retorno), mientras que entrante hacia nivel mayor exige ACL explícita."
  - q: "¿Qué propósito tiene la zona reservada 'self' en Cisco IOS Zone-Based Firewall?"
    options:
      - "Representa tráfico originado en el propio router o destinado hacia las interfaces del propio router (SSH, BGP, OSPF, ICMP al router)"
      - "Representa la red de invitados Wi-Fi"
      - "Es sinónimo de Null0"
      - "Solo sirve para servidores web Apache"
    answer: 0
    explain: "Aunque bloquees LAN->WAN, el tráfico hacia el propio router impacta la zona 'self'; para filtrarlo debes definir un zone-pair hacia/desde 'self'."
  - q: "En Cisco ASAv, ¿qué precaución debes tener al usar el comando 'ping' o probar tráfico TCP a través del firewall si esperas respuesta ICMP?"
    options:
      - "Asegurar 'inspect icmp' dentro del policy-map global_policy (de lo contrario ASA bloquea el Echo Reply de retorno aunque pase TCP/UDP)"
      - "Cambiar todas las interfaces a security-level 0"
      - "Desactivar el firewall stateful"
      - "Activar RIPv1"
    answer: 0
    explain: "Por defecto, muchas plantillas ASA no inspeccionan ICMP stateful en global_policy y el ping falla de retorno salvo añadir 'inspect icmp' o ACL explícita."
---
## Para qué sirve este tema

Un arquitecto de seguridad suele convivir con múltiples tecnologías de firewall en la misma organización: **Cisco IOS ZPF** en sucursales pequeñas sin hardware dedicado, **Cisco ASAv** en perimetrales heredados y **FortiGate NGFW** en campus/datacenter. Conocer las reglas implícitas de los tres evita brechas y cortes de conectividad.

## 1. Comparativa Arquitectónica

| Característica | Cisco IOS ZPF | Cisco ASAv | FortiGate FortiOS |
| :--- | :--- | :--- | :--- |
| Modelo | Zonas + `zone-pair` | `security-level` (0–100) + ACL | Interfaces/Zonas + Políticas top-down |
| Regla por defecto inter-zona | Deny all entre zonas distintas | Permit mayor→menor; Deny menor→mayor | **Implicit Deny total** |
| Tráfico hacia el propio equipo | Zona `self` (Permit por defecto) | Control plane / `management-access` | `set allowaccess` en interfaz |
| Inspección ICMP | `inspect` en class-map | Requiere `inspect icmp` en `global_policy` | Stateful automático |

## 2. Ejemplo Completo Cisco IOS ZPF

```cisco
zone security Z_LAN
zone security Z_WAN
!
class-map type inspect match-any CM_PASS
 match protocol tcp
 match protocol udp
 match protocol icmp
!
policy-map type inspect PM_LAN_WAN
 class type inspect CM_PASS
  inspect
 class class-default
  drop
!
zone-pair security ZP_LAN_TO_WAN source Z_LAN destination Z_WAN
 service-policy type inspect PM_LAN_WAN
```

## Errores comunes

- Mezclar en una misma interfaz comandos legacy CBAC (`ip inspect`) junto a `zone-member security`.
- En Cisco ASA, olvidar `inspect icmp` y pensar que falló el NAT al probar conectividad con `ping`.
- Poner una interfaz fuera de zona pensando que está protegida por ZPF (interfaces sin zona no pueden intercambiar tráfico hacia interfaces con zona, salvo reglas especiales).

## Checklist antes de avanzar

- [ ] Construir Zonas, Class-Map `inspect`, Policy-Map y `zone-pair` en Cisco IOS.
- [ ] Entender tráfico `self` vs tráfico en tránsito (`in-to-out`).
- [ ] Recordar inspeccionar ICMP en `global_policy` dentro de Cisco ASAv.
