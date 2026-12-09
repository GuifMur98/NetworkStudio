---
title: "IPv6 Avanzado: NAT64 Stateless/Stateful, NPTv6 y 6VPE"
order: 10
duration: 45
objectives:
  - "Comprender la traducción de protocolos IPv6-a-IPv4 mediante NAT64 Stateful usando el prefijo 64:ff9b::/96."
  - "Diferenciar 6PE y 6VPE sobre núcleo MPLS IPv4 usando MP-BGP labeled-unicast."
examTopics: ["ENCOR-1.3", "SPCOR-2.1"]
lab: "ccnp-47-ipv6-6vpe-mpbgp"
quiz:
  - q: "¿Qué prefijo bien conocido (RFC 6052) reserva IANA para embeber direcciones IPv4 dentro de IPv6 en NAT64?"
    options:
      - "64:ff9b::/96"
      - "fe80::/10"
      - "ff02::/16"
      - "fc00::/7"
    answer: 0
    explain: "El prefijo 64:ff9b::/96 permite mapear cualquier IPv4 pública en los últimos 32 bits de una dirección IPv6."
  - q: "¿Qué característica distingue 6VPE frente a 6PE en redes MPLS Service Provider?"
    options:
      - "6VPE transporta prefijos IPv6 aislados por VRF cliente usando RD/RT VPNv6"
      - "6VPE reemplaza MPLS por RIPng"
      - "6PE requiere habilitar IPv6 en todos los routers P del core"
      - "6VPE solo opera sobre Frame Relay"
    answer: 0
    explain: "Tanto 6PE como 6VPE mantienen el núcleo P exclusivamente en IPv4 MPLS, pero 6VPE añade segmentación por VRF usando AFI 2 / SAFI 128."
  - q: "¿Qué protocolo acompaña habitualmente a NAT64 para permitir que clientes IPv6-only resuelvan registros A IPv4 como registros sintéticos AAAA?"
    options:
      - "DNS64"
      - "OSPFv3"
      - "TACACS+"
      - "HSRP"
    answer: 0
    explain: "DNS64 sintetiza respuestas AAAA prefijando 64:ff9b::/96 cuando el servidor destino solo dispone de registro A IPv4."
  - q: "¿Cuál es el objetivo de NPTv6 (Network Prefix Translation IPv6)?"
    options:
      - "Traducir sin estado (1:1) un prefijo interno ULA a un prefijo global manteniendo intacto el Interface ID"
      - "Hacer sobrecarga PAT de 1000 usuarios detrás de una sola IPv4"
      - "Cifrar encabezados IPsec AH"
      - "Asignar direcciones Anycast dinámicas"
    answer: 0
    explain: "NPTv6 preserva el formato extremo a extremo mediante traducción 1:1 stateless entre prefijos /48 o /64."
---
## Para qué sirve este tema

La transición hacia redes IPv6 puras rara vez ocurre de la noche a la mañana. Los centros de datos corporativos y operadores de telecomunicaciones deben mantener clientes **IPv6-only** comunicándose con servicios heredados **IPv4-only**, evitar el *vendor lock-in* de direcciones de proveedor sin recurrir a NAT con estado, y transportar tráfico IPv6 de múltiples clientes sobre un backbone MPLS IPv4 ya existente sin reemplazar ni reconfigurar los routers internos del núcleo (**P**). En CCNP ENCOR y SPCOR, estos retos se resuelven combinando **NAT64/DNS64**, **NPTv6** y arquitecturas **6PE / 6VPE** sobre MP-BGP.

## Mecanismos de traducción IPv6: NAT64 y NPTv6

Cuando un cliente exclusivamente IPv6 necesita consumir un servidor público IPv4, se emplean mecanismos de traducción en la frontera L3. A diferencia del antiguo NAT-PT (obsoleto por RFC 4966 debido a sus problemas con DNS ALG y fragmentación), los estándares vigentes separan limpiamente la síntesis DNS de la traducción de cabeceras IP.

| Tecnología | Estado | Dirección / Prefijo clave | Caso de uso principal |
| :--- | :---: | :--- | :--- |
| **NAT64 Stateless (RFC 6145)** | Sin estado | Prefijo `/96` (ej. `64:ff9b::/96`) + mapeo 1:1 algorítmico | Centros de datos con mapeo determinista entre IPv6 e IPv4 |
| **NAT64 Stateful + DNS64** | Con estado (BIB) | Well-Known Prefix **`64:ff9b::/96`** (RFC 6052) | Clientes IPv6-only accediendo a todo Internet IPv4 con sobrecarga PAT |
| **NPTv6 (RFC 6296)** | Sin estado (1:1) | Traducción de prefijo `/48` o `/64` (ULA a GUA) | Multihoming sin BGP manteniendo intacto el Interface ID y el checksum |

En **NAT64 Stateful + DNS64**, el flujo paso a paso funciona así:
1. El cliente IPv6 consulta al resolver **DNS64** por `api.ejemplo.com`.
2. Si el dominio solo posee registro `A` (por ejemplo, `198.51.100.25`) y ningún registro `AAAA`, DNS64 sintetiza un registro `AAAA` concatenando el prefijo `64:ff9b::/96` con los 32 bits IPv4 en hexadecimal: `64:ff9b::c633:6419`.
3. El cliente envía el paquete hacia `64:ff9b::c633:6419`. El router NAT64 recibe la trama en su interfaz IPv6, traduce la cabecera IPv6 a IPv4 extrayendo `198.51.100.25` como destino y asigna una IPv4 pública más puerto origen de su pool PAT, guardando la sesión en la **Binding Information Base (BIB)**.

Por su parte, **NPTv6 (Network Prefix Translation)** no realiza sobrecarga de puertos ni mantiene tablas de sesión. Traduce únicamente los primeros 48 o 64 bits de un prefijo interno (como un prefijo ULA `fd00::/8`) hacia el prefijo global asignado por cada ISP (`2001:db8:1::/48`), ajustando los bits de suma de comprobación en el prefijo para no invalidar el checksum de TCP/UDP en el host final.

## Transporte de IPv6 sobre núcleo MPLS IPv4: 6PE y 6VPE

En un Service Provider, actualizar todos los routers P del núcleo a dual-stack IPv4/IPv6 exige cambios masivos en IGP, LDP y políticas operativas. **6PE (IPv6 Provider Edge)** y **6VPE (IPv6 VPN Provider Edge)** resuelven esto manteniendo el núcleo P **100 % IPv4 MPLS** y habilitando IPv6 únicamente en los routers de borde **PE**:

- **6PE (RFC 4798):** transporta prefijos IPv6 globales (sin VRF) mediante **MP-BGP `ipv6 unicast` con `send-label` (SAFI 4, Labeled Unicast)**. El PE de ingreso encapsula el paquete IPv6 con una etiqueta inferior de servicio `6PE` (anunciada por MP-BGP) y una etiqueta superior de transporte LDP hacia la Loopback IPv4 del PE destino, representada como dirección IPv4-mapped IPv6 (`::FFFF:10.255.0.2`).
- **6VPE (RFC 4659):** añade aislamiento multi-tenant por **VRF**. Los PE intercambian rutas en la address-family **`vpnv6 unicast`** (AFI 2 / SAFI 128) incluyendo **Route Distinguisher (RD)**, **Route Targets (RT)** y etiqueta de servicio VRF, manteniendo igualmente el transporte externo LDP IPv4 a través de los routers P.

## Configuración en Cisco IOS-XE (NAT64 Stateful y 6VPE)

El siguiente fragmento muestra la habilitación de **NAT64 Stateful** con el prefijo estándar `64:ff9b::/96` en un router de borde y la configuración del plano de control **6VPE** en un router PE:

```text
! --- Configuracion NAT64 Stateful en router de borde ---
nat64 prefix stateful 64:ff9b::/96
!
ipv6 access-list ACL_V6_CLIENTS
 permit ipv6 2001:db8:10::/48 any
!
nat64 v4 pool POOL_NAT64_PUB 203.0.113.10 203.0.113.20
nat64 v6v4 list ACL_V6_CLIENTS pool POOL_NAT64_PUB overload
!
interface GigabitEthernet0/0
 description Hacia LAN IPv6-only
 ipv6 address 2001:db8:10::1/64
 nat64 enable
!
interface GigabitEthernet0/1
 description Hacia ISP IPv4
 ip address 203.0.113.2 255.255.255.252
 nat64 enable
!
! --- Configuracion 6VPE en PE1 ---
vrf definition CLIENTE_V6
 rd 65000:106
 address-family ipv6
  route-target export 65000:106
  route-target import 65000:106
!
router bgp 65000
 neighbor 10.255.0.2 remote-as 65000
 neighbor 10.255.0.2 update-source Loopback0
 address-family vpnv6
  neighbor 10.255.0.2 activate
  neighbor 10.255.0.2 send-community extended
 address-family ipv6 vrf CLIENTE_V6
  redistribute connected
```

Para verificar traducciones activas NAT64 y rutas VPNv6 con su next-hop IPv4-mapped `::FFFF:10.255.0.2`:

```text
BR1# show nat64 translations
PE1# show bgp vpnv6 unicast all
     Network          Next Hop            Metric LocPrf Weight Path
Route Distinguisher: 65000:106 (default for vrf CLIENTE_V6)
 *>i 2001:db8:20::/64 ::FFFF:10.255.0.2         0    100      0 ?
```

## Errores comunes

- Habilitar `nat64 enable` solo en la interfaz IPv6 entrante y olvidarlo en la interfaz IPv4 saliente: el tráfico debe atravesar dos interfaces con NAT64 habilitado para ejecutarse correctamente.
- Confiar en `64:ff9b::/96` para traducir direcciones IPv4 privadas RFC 1918 (`10.0.0.0/8`, `192.168.0.0/16`): RFC 6052 prohíbe usar el Well-Known Prefix con direcciones privadas; en ese caso debe configurarse un Network-Specific Prefix (NSP).
- Olvidar `send-community extended` bajo `address-family vpnv6` en 6VPE: los Route Targets no llegan al PE remoto y los prefijos se descartan al entrar.
- Omitir la habilitación global de `ipv6 unicast-routing` en el PE antes de levantar las interfaces de VRF IPv6.

## Checklist antes de avanzar

- [ ] Trazar la conversión completa DNS64 + NAT64 Stateful usando el prefijo `64:ff9b::/96`.
- [ ] Diferenciar cuándo utilizar NPTv6 (sin estado 1:1) frente a NAT64 Stateful (sobrecarga con BIB).
- [ ] Explicar por qué los routers P no necesitan IPv6 habilitado para cursar tráfico 6PE ni 6VPE.
- [ ] Interpretar el formato de Next-Hop `::FFFF:<IPv4>` y la doble pila de etiquetas en `show bgp vpnv6 unicast all`.
