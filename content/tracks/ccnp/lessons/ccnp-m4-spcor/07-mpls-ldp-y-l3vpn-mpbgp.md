---
title: "Service Provider Core: MPLS Label Switching (LDP) y L3VPN sobre MP-BGP"
order: 7
duration: 55
objectives:
  - "Explicar el plano de datos MPLS (Push, Swap, Pop y Penultimate Hop Popping — PHP) en routers P y PE."
  - "Configurar LDP (UDP/TCP 646) alineado con Loopbacks /32 anunciadas vía IGP (OSPF/IS-IS)."
  - "Construir MPLS L3VPN aislando clientes mediante VRFs, Route Distinguishers (RD), Route Targets (RT) y VPNv4 MP-BGP."
examTopics: ["SPCOR-1.1", "SPCOR-4.1"]
lab: "ccnp-25-mpls-l3vpn-mpbgp"
quiz:
  - q: "En una red MPLS L3VPN típica (CE1 - PE1 - P - PE2 - CE2), ¿cuántas etiquetas MPLS apila el paquete cuando cruza el router central P?"
    options:
      - "2 etiquetas: externa de transporte (LDP/IGP hacia PE2) e interna de servicio VPN (anunciada por MP-BGP VPNv4)"
      - "Ninguna etiqueta; P consulta directamente las rutas privadas del cliente"
      - "Siempre 5 etiquetas VLAN 802.1Q"
      - "Solo 1 etiqueta por cada hop físico"
    answer: 0
    explain: "El router P solo conmuta por la etiqueta externa (BGP-free core) sin conocer ninguna ruta de clientes; la etiqueta interna identifica la VRF destino en PE2."
  - q: "¿Qué operación realiza el último router P antes de entregar el paquete al router PE destino cuando está activo Penultimate Hop Popping (PHP)?"
    options:
      - "POP de la etiqueta externa (Implicit Null / etiqueta 3) para que PE2 reciba directamente la etiqueta VPN y ahorre un doble lookup"
      - "Agrega 2 etiquetas adicionales"
      - "Descarta todos los paquetes UDP"
      - "Reinicia la sesión LDP"
    answer: 0
    explain: "PHP elimina la etiqueta de transporte un salto antes del PE destino evitando que el PE tenga que consultar LFIB dos veces."
  - q: "¿Qué requisito de máscara en las interfaces Loopback del IGP exige MPLS L3VPN para que LDP no rompa las LSP end-to-end?"
    options:
      - "Usar /32 en las Loopbacks de PE (o 'ip ospf network point-to-point' si en OSPF la loopback se anuncia diferente) para coincidir con el next-hop BGP"
      - "Usar siempre /8 en todas las interfaces"
      - "Desactivar CEF en todos los routers"
      - "Usar únicamente RIPv1"
    answer: 0
    explain: "Si OSPF anuncia una Loopback como /32 stub mientras LDP espera /24 (o viceversa), las etiquetas no enlazan con el next-hop VPNv4 provocando blackhole."
  - q: "¿Qué protocolo TCP/UDP utiliza LDP para descubrir vecinos y establecer sesiones de distribución de etiquetas?"
    options:
      - "UDP 646 (Discovery Hello multicast 224.0.0.2) y TCP 646 (Session)"
      - "TCP 179 únicamente"
      - "UDP 520"
      - "IP Protocol 89"
    answer: 0
    explain: "LDP descubre pares con Hellos UDP 646 hacia 224.0.0.2 y establece sesión TCP 646 entre sus Transport Addresses (LDP Router-ID)."
---
## Para qué sirve este tema

Un proveedor de servicios (**Service Provider**) conecta miles de clientes empresariales con direccionamiento privado RFC 1918 solapado. Cargar millones de rutas privadas de clientes en cada router central del backbone (**P**) agotaría la memoria y degradaría la convergencia. **MPLS L3VPN** resuelve este reto con un **núcleo BGP-free**: los routers centrales `P` conmutan paquetes por etiquetas de transporte distribuidas con **LDP**, mientras los routers de borde **PE** aíslan cada cliente en su **VRF** e intercambian prefijos VPNv4 mediante **MP-BGP**.

## Plano de datos MPLS: Push, Swap, Pop y PHP

A partir de **CEF**, cada router construye la **LIB** (todas las etiquetas recibidas) y la **LFIB** (etiquetas activas para reenvío). La cabecera MPLS (*Shim Header* de `32 bits`: `20` Label, `3` EXP/TC, `1` Bottom-of-Stack `S`, `8` TTL) se inserta entre Capa 2 y Capa 3.

En un flujo `CE1 -> PE1 -> P1 -> PE2 -> CE2`, se apilan **dos etiquetas**:
1. **Ingress PE (`PE1`):** consulta la FIB de la VRF y realiza **Push** de la **etiqueta interna de servicio VPN** (`S=1`, aprendida vía MP-BGP VPNv4 desde `PE2`) y encima la **etiqueta externa de transporte** (`S=0`, aprendida vía LDP hacia la Loopback `/32` de `PE2`).
2. **Router Central (`P1`):** lee solo la etiqueta externa y realiza **Swap** hacia el siguiente salto sin conocer rutas privadas del cliente.
3. **Penultimate Hop Popping (PHP):** siendo el último salto antes de `PE2`, `P1` recibe la etiqueta **`Implicit Null` (`3`)** anunciada por `PE2` y ejecuta **Pop** de la etiqueta externa, entregando el paquete con una sola etiqueta VPN a `PE2` para evitar doble consulta LFIB.
4. **Egress PE (`PE2`):** quita la etiqueta interna VPN (**Pop**) y entrega el paquete IPv4 nativo a `CE2`.

## Plano de control: IGP, LDP (646) y MP-BGP VPNv4

| Capa del diseño | Protocolo | Puertos / Parámetros | Qué distribuye |
| :--- | :--- | :--- | :--- |
| **1. Underlay** | OSPF / IS-IS | IP `89` / CLNS | Alcanzabilidad de **Loopbacks `/32`** entre todos los `P` y `PE` |
| **2. Transporte** | **LDP** | **UDP `646`** (Hello `224.0.0.2`) + **TCP `646`** | Etiquetas locales para cada `/32` de Loopback (nunca rutas de clientes) |
| **3. Servicio VPN** | **MP-BGP (`vpnv4`)** | TCP `179` (`AFI 1 / SAFI 128`) | Prefijos `RD:IPv4`, **Route Targets (RT)** y etiqueta VPN por VRF |
| **4. Acceso PE–CE** | eBGP, OSPF, EIGRP o estáticas | Dentro de cada `vrf` | Rutas privadas del cliente entre `CE` y `PE` |

Para evitar *blackholes* en LDP, las Loopbacks de los PE deben anunciarse como `/32` exactas en el IGP (si una Loopback en OSPF es `/24`, debe aplicarse `ip ospf network point-to-point` o usar máscara `/32`). En sesiones `vpnv4`, se requiere `send-community extended` para transportar los Route Targets.

## Configuración completa en PE1 y verificación LFIB/VPNv4

```text
ip cef
mpls ip
mpls label protocol ldp
mpls ldp router-id Loopback0 force
!
vrf definition CLIENTE_CORP
 rd 65000:100
 address-family ipv4
  route-target export 65000:100
  route-target import 65000:100
!
interface Loopback0
 ip address 10.255.0.1 255.255.255.255
!
interface GigabitEthernet0/0
 ip address 10.0.12.1 255.255.255.252
 mpls ip
!
interface GigabitEthernet0/1
 vrf forwarding CLIENTE_CORP
 ip address 192.168.10.1 255.255.255.252
!
router ospf 1
 router-id 10.255.0.1
 mpls ldp autoconfig
 network 10.0.0.0 0.255.255.255 area 0
!
router bgp 65000
 bgp router-id 10.255.0.1
 neighbor 10.255.0.2 remote-as 65000
 neighbor 10.255.0.2 update-source Loopback0
 address-family vpnv4
  neighbor 10.255.0.2 activate
  neighbor 10.255.0.2 send-community extended
 address-family ipv4 vrf CLIENTE_CORP
  neighbor 192.168.10.2 remote-as 65101
```

Comandos de auditoría para verificar sesiones LDP, la LFIB y las etiquetas VPNv4:

```text
PE1# show mpls ldp neighbor
PE1# show mpls forwarding-table
Local      Outgoing   Prefix           Bytes Label   Outgoing   Next Hop
Label      Label      or Tunnel Id     Switched      interface
16         Pop Label  10.255.0.3/32    0             Gi0/0      10.0.12.2
17         19         10.255.0.2/32    14200         Gi0/0      10.0.12.2
PE1# show bgp vpnv4 unicast all summary
PE1# show bgp vpnv4 unicast vrf CLIENTE_CORP labels
```

## Diseño Avanzado de RD vs Route Target y Sincronización LDP-IGP

Aunque muchos administradores novatos confunden ambos parámetros, cumplen funciones totalmente distintas en **MPLS L3VPN**:
- **Route Distinguisher (`rd 65000:100`):** Es un prefijo de `64 bits` cuyo **único propósito** es hacer único un prefijo IPv4 solapado (`10.10.0.0/24` de dos clientes diferentes) dentro de la tabla BGP `vpnv4` creando direcciones de `96 bits` (`65000:100:10.10.0.0/24` vs `65000:200:10.10.0.0/24`). En topologías redundantes con múltiples PEs por cliente, usar **un RD único por VRF y por PE** (ej. `10.255.0.1:100` en PE1 y `10.255.0.2:100` en PE2) permite que un Route Reflector propague **ambos caminos** para balanceo **BGP Multipath / PIC Edge**.
- **Route Target (`rt export` / `rt import`):** Es una **Extended Community BGP** que controla la política de conectividad (topologías Full-Mesh, Hub-and-Spoke o Extranet de servicios compartidos importando selectivamente RTs específicos sin mezclar tablas).

### Protección LDP-IGP Synchronization (`mpls ldp sync`)
Cuando un enlace del núcleo se recupera tras un fallo físico, **OSPF/IS-IS converge en segundos antes de que LDP termine de intercambiar etiquetas** con el vecino. Sin sincronización, OSPF redirige tráfico VPN hacia ese enlace recién levantado, pero al no existir aún etiqueta LDP en la LFIB, el router descarta el tráfico (**micro-blackhole**). Configurar `mpls ldp sync` bajo `router ospf` obliga al IGP a anunciar el enlace con métrica máxima (`65535` en OSPF) hasta que la sesión TCP LDP alcance el estado `Operational`.

## Errores comunes

- Deshabilitar `ip cef` en algún router P o PE: MPLS no generará la LIB/LFIB ni conmutará etiquetas.
- Usar `Loopback0` `/24` en OSPF sin `ip ospf network point-to-point`: OSPF anunciará `/32` mientras LDP asigna etiqueta al `/24`, mostrando `No Label` en la LFIB y creando *blackhole*.
- Omitir `update-source Loopback0` en la sesión MP-BGP `vpnv4`: rompe el emparejamiento entre el Next-Hop BGP y el FEC `/32` de LDP.
- Olvidar `mpls ip` en una interfaz del núcleo `P`: OSPF levantará normalmente, pero los paquetes MPLS caerán silenciosamente en ese salto.

## Checklist antes de avanzar

- [ ] Explicar **Push**, **Swap**, **Pop** y el rol de **PHP (`Implicit Null`, etiqueta 3)**.
- [ ] Trazar la pila de **2 etiquetas** (Transporte LDP externa + Servicio VPNv4 interna) entre `CE1` y `CE2`.
- [ ] Diagnosticar *blackholes* provocados por discrepancias de máscara `/32` en Loopbacks OSPF + LDP.
- [ ] Auditar sesiones y etiquetas con `show mpls ldp neighbor`, `show mpls forwarding-table` y `show bgp vpnv4 unicast`.
