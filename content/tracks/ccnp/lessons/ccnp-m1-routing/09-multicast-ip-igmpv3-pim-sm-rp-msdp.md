---
title: "Multicast Empresarial: IGMPv2/v3, PIM Sparse Mode, RP y MSDP"
order: 9
duration: 50
objectives:
  - "Diferenciar árboles compartidos (*,G) frente a árboles por origen (S,G) y la comprobación RPF contra bucles multicast."
  - "Desplegar PIM Sparse Mode con Static RP, Auto-RP, BSR e Anycast-RP mediante MSDP entre dominios."
examTopics: ["ENCOR-1.4", "SPCOR-2.2"]
lab: "ccnp-41-multicast-pim-sm-rp"
quiz:
  - q: "¿Qué verificación realiza un router PIM antes de aceptar un paquete multicast en una interfaz entrante?"
    options:
      - "Reverse Path Forwarding (RPF check) contra la tabla de enrutamiento unicast"
      - "Búsqueda en tabla ARP inversa"
      - "Inspección de campo Window Size TCP"
      - "Cálculo de costo STP en la VLAN"
    answer: 0
    explain: "RPF asegura que el paquete llegue por la interfaz óptima hacia el origen S o hacia el RP, previniendo bucles multicast."
  - q: "¿Qué mensajes IGMP envía un host en IGMPv3 para recibir tráfico únicamente de una fuente específica (SSM)?"
    options:
      - "Membership Report con modo INCLUDE (S,G)"
      - "General Query universal"
      - "PIM Register-Stop"
      - "OSPF LSA Type 4"
    answer: 0
    explain: "IGMPv3 permite Source-Specific Multicast (232.0.0.0/8) mediante filtros INCLUDE/EXCLUDE sin requerir RP."
  - q: "¿Qué par de protocolos resuelven la redundancia de Rendezvous Point en Anycast-RP clásico IPv4?"
    options:
      - "Múltiples RPs compartiendo la misma IP /32 sincronizados por MSDP"
      - "HSRP en interfaces loopback"
      - "LACP Port-Channel entre routers L3"
      - "DNS Round Robin"
    answer: 0
    explain: "Anycast-RP configura la misma IP loopback en dos RPs y utiliza MSDP (TCP 639) para intercambiar mensajes SA (Source Active)."
  - q: "¿Qué dirección IP usan las interfaces multicast para enviar mensajes PIM Hello hacia vecinos en el mismo segmento?"
    options:
      - "224.0.0.13 (All-PIM-Routers)"
      - "224.0.0.5"
      - "224.0.0.2"
      - "239.255.255.250"
    answer: 0
    explain: "PIMv2 intercambia paquetes Hello periódicos hacia 224.0.0.13 con protocolo IP número 103."
---
## Para qué sirve este tema

En transmisiones IPTV corporativas o flujos financieros en tiempo real, enviar un flujo unicast independiente a cada receptor satura el backbone WAN. **IP Multicast** permite que un emisor transmita un único flujo hacia una dirección Clase D (`224.0.0.0/4`) y que los routers repliquen el paquete solo hacia interfaces con receptores activos. En ENCOR y SPCOR es clave dominar la suscripción con **IGMPv2/v3**, los árboles `(*,G)` y `(S,G)` en **PIM Sparse Mode**, la comprobación **RPF** y la redundancia del **Rendezvous Point (RP)** mediante **Anycast-RP y MSDP**.

## Modelos ASM vs SSM, IGMPv3 y verificación RPF

El plano de control multicast une la señalización LAN (**IGMP**) con el enrutamiento L3 (**PIM**). Antes de aceptar cualquier paquete multicast, el router ejecuta el **RPF Check**: verifica en su tabla unicast si la interfaz de llegada coincide con el camino más corto de vuelta hacia el origen `S` (árbol `(S,G)`) o hacia el `RP` (árbol `(*,G)`). Si falla el RPF check, descarta el paquete para impedir bucles.

| Modelo / Protocolo | Rango / Dirección | Mecanismo principal | Ventaja operativa |
| :--- | :--- | :--- | :--- |
| **ASM (Any-Source)** | `224.0.0.0 – 239.255.255.255` | PIM-SM con **Rendezvous Point (RP)** | El receptor no necesita conocer la IP del emisor |
| **SSM (Source-Specific)** | `232.0.0.0/8` + **IGMPv3** | Reportes `INCLUDE (S,G)` directos al origen | Elimina el RP, simplifica seguridad y reduce estado |
| **Admin Scoped** | `239.0.0.0/8` | Equivalente multicast privado (RFC 2365) | Uso interno corporativo sin colisiones globales |
| **IGMPv2 / IGMPv3** | `224.0.0.2` / `224.0.0.22` | Leave rápido (v2) y filtros `INCLUDE/EXCLUDE` (v3) | Baja latencia de salida y soporte nativo SSM |

## Flujo PIM-SM, SPT Switchover y Anycast-RP con MSDP

En **PIM-SM** (modelo *pull*), las interfaces no reciben tráfico hasta ser solicitado. El flujo sigue tres pasos:
1. **Árbol compartido `(*,G)`:** el Last-Hop Router (LHR) recibe el IGMP Report y envía `PIM Join (*,G)` salto a salto hacia el **RP**.
2. **Registro de fuente:** al transmitir el emisor `S`, su First-Hop Router (FHR) encapsula los paquetes en mensajes unicast **PIM Register** hacia el RP.
3. **SPT Switchover:** el RP reenvía por el árbol `(*,G)` y envía `Join (S,G)` al FHR seguido de `Register-Stop`. Por defecto en Cisco IOS (`ip pim spt-threshold 0`), al recibir el primer paquete, el LHR descubre a `S`, envía `PIM Join (S,G)` directo por el camino óptimo (**SPT**) y poda el árbol compartido hacia el RP.

El RP puede definirse manualmente (**Static RP**), con **Auto-RP** (`224.0.1.39`/`40`, requiere `ip pim autorp listener` en Sparse Mode) o mediante **BSR** estándar. Para alta disponibilidad IPv4, **Anycast-RP + MSDP** configura la **misma Loopback `/32`** en dos o más RPs y la anuncia en el IGP para que cada router use el RP más cercano. Ambos RPs establecen una sesión **MSDP sobre TCP `639`** con sus Loopbacks únicas e intercambian mensajes **SA (Source Active)** sincronizando las fuentes `(S,G)` activas.

## Configuración y verificación en Cisco IOS-XE

```text
ip multicast-routing distributed
!
interface Loopback0
 description Peering MSDP unico por RP
 ip address 10.255.1.1 255.255.255.255
 ip pim sparse-mode
!
interface Loopback10
 description IP Anycast-RP compartida entre RP1 y RP2
 ip address 10.255.255.1 255.255.255.255
 ip pim sparse-mode
!
interface GigabitEthernet0/0
 ip pim sparse-mode
!
ip pim rp-address 10.255.255.1
ip pim ssm default
!
ip msdp peer 10.255.1.2 connect-source Loopback0
ip msdp originator-id Loopback0
```

Para comprobar adyacencias PIM (`224.0.0.13`, protocolo IP `103`), confirmar rutas RPF e inspeccionar la tabla `mroute`:

```text
RP1# show ip pim neighbor
RP1# show ip rpf 10.10.10.50
RP1# show ip mroute 239.1.1.10
(*, 239.1.1.10), 00:05:12/00:02:45, RP 10.255.255.1, flags: SJC
  Incoming interface: Null, RPF nbr 0.0.0.0
  Outgoing interface list:
    GigabitEthernet0/0, Forward/Sparse, 00:05:12/00:02:45
RP1# show ip msdp summary
```

## Interpretación de Flags `show ip mroute`, IGMP Snooping y Auto-RP / BSR

Para diagnosticar enrutamiento multicast en CCNP, es indispensable leer los **flags** de cada entrada `(*,G)` o `(S,G)` en `show ip mroute`:

| Flag | Significado | Interpretación Diagnóstica |
| :---: | :--- | :--- |
| **`S`** | Sparse Mode | Grupo operando en modo PIM-SM |
| **`C`** | Connected | Existen receptores directamente conectados en una interfaz local (vía IGMP) |
| **`L`** | Local | El propio router es miembro receptor de ese grupo (por ejemplo `ip igmp join-group`) |
| **`J`** | Join to SPT | Indica que la tasa superó el umbral y los routers LHR conmutarán hacia el árbol `(S,G)` |
| **`T`** | SPT-bit Set | El tráfico ya se está recibiendo directamente por el árbol de camino más corto `(S,G)` |
| **`P`** | Pruned | No quedan receptores ni interfaces en la lista saliente (`OIL: Null`); flujo podado |
| **`F`** | Register Flag | El router FHR está registrando activamente la fuente hacia el RP |

### Control Multicast en Capa 2: IGMP Snooping y Mrouter Ports
Por defecto, un switch L2 trata las direcciones MAC multicast (`0100.5eXX.XXXX`) como tráfico desconocido e inunda todo el dominio VLAN. Al habilitar **IGMP Snooping** (activo por defecto en Cisco Catalyst), el switch inspecciona mensajes IGMP *Membership Report* y *Leave*, creando entradas puntuales en su tabla CAM para entregar el flujo exclusivamente a los puertos con receptores y enviando los reportes hacia los **mrouter ports** (puertos conectados a routers PIM detectados mediante *IGMP Queries* o tráfico PIM Hello `224.0.0.13`).

### Descubrimiento Dinámico de RP: Auto-RP vs BSR (RFC 5059)
- **Auto-RP (Propietario Cisco):** El *Candidate-RP* anuncia su servicio hacia `224.0.1.39` y los *Mapping Agents* difunden el mapa ganador en `224.0.1.40`. Como esos grupos son multicast y al inicio no existe RP conocido para unirse a ellos en Sparse Mode puro, Cisco requiere el comando global **`ip pim autorp listener`** (o interfaces en `sparse-dense-mode`).
- **BSR (*Bootstrap Router*, Estándar IETF):** El *Candidate-BSR* se inunda salto a salto mediante mensajes **PIM Bootstrap (`224.0.0.13`)**, eliminando la dependencia de Sparse-Dense Mode y facilitando la interoperabilidad multivendor (Cisco ↔ Juniper / Arista / FortiGate).

## Errores comunes

- Habilitar `ip pim sparse-mode` en interfaces físicas olvidando `ip multicast-routing` global o en la interfaz `Loopback` del RP.
- Usar **Auto-RP** en modo puramente Sparse sin `ip pim autorp listener`: se bloquea el descubrimiento de los grupos `224.0.1.39` y `224.0.1.40`.
- Sufrir fallos **RPF** por rutas asimétricas o túneles GRE sin agregar una ruta estática `ip mroute`.
- Omitir `ip msdp originator-id Loopback0` en Anycast-RP: si MSDP anuncia la IP Anycast compartida, el RP vecino descartará los mensajes SA por fallo de RPF en MSDP.

## Checklist antes de avanzar

- [ ] Trazar la secuencia completa desde `PIM Join (*,G)` y `PIM Register` hasta `SPT Switchover`.
- [ ] Diagnosticar descartes multicast validando el camino inverso con `show ip rpf <origen>`.
- [ ] Diferenciar aplicaciones ASM frente a SSM (`232.0.0.0/8` + IGMPv3).
- [ ] Configurar Anycast-RP IPv4 sincronizando fuentes entre RPs mediante MSDP TCP `639`.
