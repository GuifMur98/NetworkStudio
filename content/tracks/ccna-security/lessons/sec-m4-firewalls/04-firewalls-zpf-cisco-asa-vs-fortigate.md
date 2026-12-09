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

En infraestructuras reales es habitual administrar varias plataformas de firewall dentro de la misma organización: **Cisco IOS Zone-Based Policy Firewall (ZPF)** en sucursales sin hardware dedicado, **Cisco ASAv** en perímetros heredados o concentradores VPN, y **FortiGate FortiOS** como NGFW de campus o datacenter. Aunque los tres mantienen una tabla de sesiones stateful para permitir automáticamente el tráfico de retorno, sus reglas implícitas entre zonas, el manejo del plano de control del propio equipo y la sintaxis de NAT difieren radicalmente. Dominar estas diferencias previene cortes silenciosos y brechas de exposición.

## Comparativa arquitectónica: Cisco IOS ZPF, Cisco ASAv y FortiGate

| Característica | Cisco IOS ZPF | Cisco ASAv | FortiGate FortiOS |
| :--- | :--- | :--- | :--- |
| **Modelo lógico** | Zonas de seguridad + `zone-pair` unidireccional | `security-level` (0–100) por interfaz + ACLs | Interfaces/Zonas + Políticas Top-Down (First Match) |
| **Regla implícita inter-zona** | **Deny all** entre zonas distintas | Permit mayor hacia menor; Deny menor hacia mayor | **Implicit Deny total** (salvo política explícita) |
| **Tráfico intra-zona** | Permitido por defecto entre interfaces de la misma zona | Bloqueado salvo `same-security-traffic permit inter-interface` | Bloqueado salvo política explícita intra-zona |
| **Tráfico hacia el propio equipo** | Zona reservada `self` (permitido por defecto sin `zone-pair`) | Control plane / `management-access` + ACL `control-plane` | `set allowaccess` en interfaz + `local-in-policy` |
| **Inspección ICMP** | Requiere `match protocol icmp` + `inspect` | Requiere `inspect icmp` en `global_policy` | Inspección stateful automática en la política |
| **Modelo NAT** | `ip nat inside/outside` separado del ZPF | Object NAT (`nat (inside,outside)`) y Twice NAT | SNAT en política firewall o Central NAT + VIPs |

## Mecánica de Cisco IOS ZPF y la zona especial `self`

En **ZPF**, una interfaz sin zona asignada no puede intercambiar tráfico con una interfaz que pertenezca a una zona (excepto si la comunicación termina en el propio router). El flujo de configuración sigue el estándar **C3PL (Cisco Common Classification Policy Language)**:

1. **Class-Map (`type inspect`):** define qué tráfico se clasifica mediante protocolos L4/L7 (`match protocol tcp`) o una ACL (`match access-group name ACL_DMZ`).
2. **Policy-Map (`type inspect`):** asocia una acción a cada clase: `inspect` (stateful, crea entrada en tabla de sesiones y abre el retorno dinámico), `pass` (stateless unidireccional sin retorno automático) o `drop` (descarta y opcionalmente registra con `log`).
3. **Zone-Pair:** enlaza un sentido exacto (`source Z_LAN destination Z_WAN`) aplicando el `policy-map`. Si además necesitas que la LAN alcance una DMZ, debes crear otro `zone-pair` específico `Z_LAN` hacia `Z_DMZ`.

La zona **`self`** representa al propio router (SSH, OSPF, BGP, NTP, ICMP hacia sus IPs). Por defecto, si no defines un `zone-pair` que involucre `self`, todo el tráfico originado o destinado al router queda permitido; si creas un `zone-pair` hacia `self`, debes permitir explícitamente los protocolos de gestión y enrutamiento para no cortar adyacencias OSPF/BGP ni tu sesión SSH.

## Implementación paralela: IOS ZPF, ASAv y FortiGate

A continuación se muestra cómo permitir navegación TCP/UDP/ICMP desde la red interna hacia la WAN en las tres plataformas:

```text
! === 1. Cisco IOS Zone-Based Policy Firewall (ZPF) ===
zone security Z_LAN
zone security Z_WAN
!
ip access-list extended ACL_LAN_OUT
 permit ip 10.10.10.0 0.0.0.255 any
!
class-map type inspect match-all CM_LAN_TO_WAN
 match access-group name ACL_LAN_OUT
 match protocol tcp
! Nota: usa match-any si combinas multiples protocolos en la misma clase
class-map type inspect match-any CM_PROTO_BASICOS
 match protocol tcp
 match protocol udp
 match protocol icmp
!
policy-map type inspect PM_LAN_WAN
 class type inspect CM_PROTO_BASICOS
  inspect
 class class-default
  drop log
!
zone-pair security ZP_LAN_WAN source Z_LAN destination Z_WAN
 service-policy type inspect PM_LAN_WAN
!
interface GigabitEthernet0/0
 zone-member security Z_WAN
interface GigabitEthernet0/1
 zone-member security Z_LAN
```

En **Cisco ASAv**, el equivalente básico con Object NAT e inspección ICMP en `global_policy` y la política equivalente en **FortiGate CLI** se expresan así:

```text
! === 2. Cisco ASAv (Security-Levels + Object NAT + Inspect ICMP) ===
interface GigabitEthernet0/0
 nameif outside
 security-level 0
 ip address 203.0.113.2 255.255.255.252
interface GigabitEthernet0/1
 nameif inside
 security-level 100
 ip address 10.10.10.1 255.255.255.0
!
object network OBJ_LAN
 subnet 10.10.10.0 255.255.255.0
 nat (inside,outside) dynamic interface
!
policy-map global_policy
 class inspection_default
  inspect icmp
```

```text
# === 3. FortiGate FortiOS (Política Stateful + NAT + Inspección) ===
config firewall policy
    edit 1
        set name "LAN_to_WAN"
        set srcintf "port2"
        set dstintf "port1"
        set action accept
        set srcaddr "all"
        set dstaddr "all"
        set schedule "always"
        set service "HTTP" "HTTPS" "DNS" "PING"
        set nat enable
        set logtraffic all
    next
end
```

Para verificar las sesiones activas en caliente: en IOS ZPF ejecuta `show policy-map type inspect zone-pair sessions`; en ASAv usa `show conn` y `show xlate`; y en FortiGate revisa `get system session list` o `diagnose sys session list`.

## Errores comunes

- **Mezclar comandos legacy CBAC (`ip inspect`) con ZPF en la misma interfaz:** Cisco IOS prohíbe combinar ambos motores; migra completamente a `zone-member security`.
- **En Cisco ASA, olvidar `inspect icmp` dentro de `global_policy`:** el tráfico TCP funciona correctamente, pero cualquier `ping` desde `inside` hacia `outside` falla al ser bloqueado el `Echo Reply` de retorno, lo que lleva a diagnosticar erróneamente un fallo de NAT o ruteo.
- **Usar `match-all` con varios `match protocol` en ZPF:** ningún paquete es TCP y UDP simultáneamente, por lo que la clase nunca coincidiría; combina múltiples protocolos con `class-map type inspect match-any`.
- **Olvidar el `class class-default` con `drop` explícito o crear solo el `zone-pair` de ida esperando tráfico desde DMZ sin otro `zone-pair`:** las políticas de retorno solo aplican a sesiones iniciadas en el sentido del `zone-pair` configurado.

## Checklist antes de avanzar

- [ ] Construir Class-Map (`match-any` vs `match-all`), Policy-Map (`inspect`/`pass`/`drop`) y `zone-pair` en Cisco IOS.
- [ ] Explicar el comportamiento de la zona `self` frente al tráfico en tránsito entre zonas.
- [ ] Configurar `security-level`, Object NAT e `inspect icmp` en Cisco ASAv.
- [ ] Verificar sesiones activas con `show policy-map type inspect zone-pair sessions`, `show conn` y `diagnose sys session list`.
