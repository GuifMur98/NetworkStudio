---
title: "DMVPN Fases 1, 2, 3 (NHRP Shortcut) y FlexVPN IKEv2"
order: 11
duration: 50
objectives:
  - "Comparar DMVPN Fase 1 (todo vía Hub), Fase 2 (Spoke-to-Spoke sin sumarización) y Fase 3 (NHRP Redirect/Shortcut)."
  - "Diseñar túneles dinámicos modernos basados en IKEv2 mediante FlexVPN Virtual-Template."
examTopics: ["ENCOR-2.2", "ENARSI-3.1"]
lab: "ccnp-42-dmvpn-fase3-nhrp-shortcut"
quiz:
  - q: "¿Qué dos comandos habilitan DMVPN Fase 3 evitando que el tráfico Spoke-to-Spoke siga pasando por el Hub incluso con rutas sumarizadas?"
    options:
      - "ip nhrp redirect en el Hub e ip nhrp shortcut en los Spokes"
      - "tunnel mode gre ip"
      - "no ip next-hop-self eigrp"
      - "redistribute static metric 1"
    answer: 0
    explain: "El Hub responde con NHRP Traffic Indication (redirect) y los Spokes resuelven el NBMA destino con NHRP Resolution sobrescribiendo su CEF vía shortcut."
  - q: "¿Qué protocolo sustituye a los túneles multipunto mGRE + NHRP heredados dentro de Cisco FlexVPN moderno?"
    options:
      - "IKEv2 con interfaces Virtual-Access clonadas desde Virtual-Template (DVTI)"
      - "PPTP"
      - "L2TPv2 sin cifrado"
      - "GRE punto a punto estático manual"
    answer: 0
    explain: "FlexVPN unifica Remote Access, Site-to-Site y Hub-and-Spoke bajo estándares IKEv2 e interfaces Dynamic Virtual Tunnel Interface (DVTI)."
  - q: "¿Qué ocurre en DMVPN Fase 2 si el Hub sumariza los prefijos de los Spokes antes de anunciarlos?"
    options:
      - "El Spoke mantiene como Next-Hop al Hub y nunca crea túnel dinámico directo hacia el otro Spoke"
      - "El enlace cae por BFD"
      - "NHRP envía broadcast por multicast OSPF"
      - "Se activa automatización VXLAN"
    answer: 0
    explain: "DMVPN Fase 2 requiere Next-Hop preservado por prefijo específico; la sumarización rompe el establecimiento directo Spoke-to-Spoke, problema resuelto por Fase 3."
  - q: "¿En qué fase DMVPN las interfaces de los Spokes usan túneles punto a punto hacia el Hub y no soportan túneles directos entre Spokes?"
    options:
      - "Fase 1"
      - "Fase 2"
      - "Fase 3"
      - "Todas las anteriores"
    answer: 0
    explain: "En DMVPN Fase 1 solo el Hub usa mGRE; los Spokes operan GRE point-to-point por lo que todo tráfico pasa por el Hub."
---
## Para qué sirve este tema

Conectar decenas o cientos de sucursales mediante túneles IPsec punto a punto estáticos vuelve inmanejable el router central y se rompe ante cambios dinámicos de IP en enlaces de banda ancha. **DMVPN (Dynamic Multipoint VPN)** resuelve este reto combinando **mGRE**, **NHRP**, **IPsec** y enrutamiento dinámico para levantar túneles bajo demanda con configuración mínima en el Hub. Por su parte, **FlexVPN** moderniza las VPN dinámicas en Cisco IOS-XE sustituyendo mGRE/NHRP heredados por **IKEv2** estándar e interfaces virtuales clonadas (**DVTI**).

## Evolución de DMVPN: Fase 1, Fase 2 y Fase 3

El comportamiento de **DMVPN** depende de cómo los Spokes resuelven las direcciones físicas NBMA mediante **NHRP** y de si el protocolo de enrutamiento dinámico preserva el **Next-Hop** original.

| Característica técnica | DMVPN Fase 1 | DMVPN Fase 2 | DMVPN Fase 3 |
| :--- | :--- | :--- | :--- |
| **Túnel en Hub / Spoke** | Hub mGRE / Spoke GRE P2P | Ambos mGRE (`gre multipoint`) | Ambos mGRE (`gre multipoint`) |
| **Tráfico Spoke-to-Spoke** | Pasa siempre por el Hub | Directo Spoke-to-Spoke | Directo Spoke-to-Spoke |
| **Preservación Next-Hop** | No requerida | **Obligatoria** (`no ip next-hop-self`) | No requerida (CEF override) |
| **Sumarización en el Hub** | **Sí** | **No** (rompe Next-Hop específico) | **Sí** (Redirect + Shortcut) |
| **Comandos clave** | `tunnel destination <Hub>` | Sin `redirect`/`shortcut` | `ip nhrp redirect` + `ip nhrp shortcut` |

En **DMVPN Fase 2**, si el Hub sumariza prefijos de sucursales, los Spokes pierden el Next-Hop individual del Spoke destino. **DMVPN Fase 3** lo soluciona en el plano de datos: cuando el primer paquete entre dos Spokes cruza el Hub, este responde con **NHRP Traffic Indication** (`ip nhrp redirect`); el Spoke origen consulta por NHRP la IP NBMA real del Spoke destino y, mediante `ip nhrp shortcut`, sobrescribe la entrada **CEF** para ese destino levantando el túnel directo sin alterar la ruta sumarizada en la RIB.

## Arquitectura FlexVPN basada en IKEv2 y Virtual-Template

**Cisco FlexVPN** unifica VPNs site-to-site, acceso remoto y hub-and-spoke bajo **IKEv2 (RFC 7296)**. En lugar de túneles multipunto mGRE + NHRP, el Hub define una **`interface Virtual-Template1 type tunnel`**. Al autenticarse cada Spoke mediante IKEv2 (PSK asimétrica, PKI o EAP), el Hub clona dinámicamente una interfaz dedicada punto a punto llamada **DVTI (Dynamic Virtual Tunnel Interface / Virtual-Access)**. Esto permite aplicar QoS por cliente, autorizaciones AAA individuales, transporte dual-stack IPv4/IPv6 nativo sin cabecera GRE adicional e inyección de rutas vía **IKEv2 Route Authorization**.

## Configuración y verificación de DMVPN Fase 3 con IKEv2

```text
! --- Configuracion en HUB (DMVPN Fase 3 + IKEv2) ---
crypto ikev2 keyring KR_DMVPN
 peer ALL_SPOKES
  address 0.0.0.0 0.0.0.0
  pre-shared-key cisco12345
!
crypto ikev2 profile PROF_IKEV2
 match identity remote address 0.0.0.0
 authentication remote pre-share
 authentication local pre-share
 keyring local KR_DMVPN
!
crypto ipsec profile IPSEC_DMVPN
 set ikev2-profile PROF_IKEV2
!
interface Tunnel0
 ip address 172.16.0.1 255.255.255.0
 no ip redirects
 ip nhrp network-id 30
 ip nhrp map multicast dynamic
 ip nhrp redirect
 ip summary-address eigrp 100 10.0.0.0 255.0.0.0
 tunnel source GigabitEthernet0/0
 tunnel mode gre multipoint
 tunnel key 30
 tunnel protection ipsec profile IPSEC_DMVPN
!
! --- Configuracion en SPOKE1 ---
interface Tunnel0
 ip address 172.16.0.11 255.255.255.0
 no ip redirects
 ip nhrp network-id 30
 ip nhrp nhs 172.16.0.1 nbma 203.0.113.1 multicast
 ip nhrp redirect
 ip nhrp shortcut
 ip mtu 1400
 ip tcp adjust-mss 1360
 tunnel source GigabitEthernet0/0
 tunnel mode gre multipoint
 tunnel key 30
 tunnel protection ipsec profile IPSEC_DMVPN
```

Comandos de auditoría para validar el estado del túnel estático hacia el Hub (`S`) frente a túneles dinámicos Spoke-to-Spoke (`D`):

```text
SPOKE1# show dmvpn
SPOKE1# show ip nhrp brief
SPOKE1# show ip route 10.20.0.0
  % 10.20.0.0/24 via 172.16.0.12 (nhrp), Tunnel0
SPOKE1# show crypto ikev2 sa
```

## Configuración Comparativa de FlexVPN DVTI (Hub-and-Spoke)

Frente al túnel multipunto `Tunnel0` de DMVPN, **FlexVPN** utiliza en el Hub una plantilla `Virtual-Template1 type tunnel` combinada con `virtual-template 1` dentro del `crypto ikev2 profile`. Cada vez que un Spoke se autentica con su túnel `ipsec ipv4`, el Hub instancia dinámicamente una interfaz `Virtual-Access`:

```text
! --- Hub FlexVPN con DVTI (Dynamic Virtual Tunnel Interface) ---
interface Virtual-Template1 type tunnel
 ip unnumbered Loopback0
 tunnel source GigabitEthernet0/0
 tunnel mode ipsec ipv4
 tunnel protection ipsec profile IPSEC_DMVPN
!
crypto ikev2 profile PROF_IKEV2
 virtual-template 1
```

### Parámetros Operativos Clave de NHRP en Producción
- **`ip nhrp authentication <clave>`:** Cadena de hasta 8 caracteres (en IOS tradicional) que valida los mensajes NHRP Registration y Resolution entre Hub y Spokes dentro del mismo `network-id`.
- **`ip nhrp holdtime <segundos>`:** Define cuánto tiempo mantiene el Hub (o Spoke remoto) la asociación `Overlay <-> NBMA` en caché antes de expirarla (el Spoke envía registros periódicos cada `1/3` del holdtime).
- **Redundancia Dual-Hub:** Los Spokes apuntan simultáneamente a dos `ip nhrp nhs` (Hub1 y Hub2) en un único `Tunnel0` o en dos túneles paralelos (modelo Dual-Cloud) permitiendo failover automático si cae el Hub principal.

## Errores comunes

- Mantener activo `ip split-horizon eigrp` en el `Tunnel0` del Hub: impide que el Hub re-anuncie rutas de un Spoke hacia los demás Spokes.
- Configurar distinto `ip nhrp network-id` o `tunnel key` entre Hub y Spokes, bloqueando el registro NHRP.
- Olvidar `ip nhrp map multicast dynamic` en el Hub o `multicast` en el comando `ip nhrp nhs` del Spoke: los Hellos de EIGRP u OSPF no se replicarán por el túnel.
- Omitir `ip mtu 1400` e `ip tcp adjust-mss 1360`: la sobrecarga de GRE (`24 B`) más IPsec ESP (`~56 B`) fragmentará o colgará sesiones TCP en Internet.

## Checklist antes de avanzar

- [ ] Comparar el manejo del Next-Hop y la sumarización en DMVPN Fase 1, Fase 2 y Fase 3.
- [ ] Trazar la secuencia completa `ip nhrp redirect` + Traffic Indication + `ip nhrp shortcut`.
- [ ] Explicar cómo FlexVPN utiliza IKEv2 y `Virtual-Template` para crear interfaces DVTI dinámicas.
- [ ] Interpretar el estado `UP`, `IKE` y las banderas `S`/`D` en `show dmvpn` y `show ip nhrp`.
