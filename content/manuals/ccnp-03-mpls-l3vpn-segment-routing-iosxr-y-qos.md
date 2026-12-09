---
title: "CCNP 03 · Service Provider Core: MPLS L3VPN, Segment Routing, IOS-XR RPL y MPLS QoS"
order: 32
category: "Cisco CCNP"
description: "Manual maestro CCNP Service Provider (350-501 SPCOR): flujo MPLS L3VPN (RD/RT/6VPE), Segment Routing SR-MPLS/SRv6 con TI-LFA, Cisco IOS-XR (commits, RPL, LPTS), modelos MPLS DiffServ QoS, L2VPN EVPN y orquestación Cisco NSO."
readTimeMinutes: 55
---

# Manual Maestro SPCOR: MPLS L3VPN, Segment Routing, IOS-XR y QoS Carrier-Grade

## 1. Propósito Operativo en Redes Service Provider Core

Una red de Proveedor de Servicios (*Carrier / ISP*) transporta simultáneamente tráfico residencial masivo, enlaces móviles 5G (*xHaul*) y redes privadas corporativas de miles de clientes con Acuerdos de Nivel de Servicio (**SLA**) estrictos de latencia, pérdida y disponibilidad superior al `99.999 %`. Para lograrlo a escala de cientos de miles de prefijos sin degradar los routers troncales, el currículo **CCNP Service Provider (350-501 SPCOR)** se apoya en cuatro pilares:

1. **Núcleo Libre de BGP (*BGP-Free Core*) con MPLS L3VPN / EVPN:** Los routers centrales (**P**) conmutan paquetes únicamente por etiquetas sin almacenar rutas de clientes ni la tabla completa de Internet.
2. **Segment Routing (SR-MPLS / SRv6):** Sustituye los protocolos complejos de señalización de etiquetas (**LDP** y **RSVP-TE**) codificando la ruta directamente en la cabecera del paquete (*Source Routing*) y garantizando protección **TI-LFA** en menos de `50 ms`.
3. **Sistema Operativo Modular Cisco IOS-XR:** Arquitectura microkernel protegida por hardware (**LPTS**), commits transaccionales en dos fases y políticas programables mediante **RPL (*Route Policy Language*)**.
4. **Calidad de Servicio MPLS (DiffServ) y Automatización con Cisco NSO:** Preservación de prioridades de tráfico entre el cliente y el núcleo mediante los modelos *Uniform*, *Pipe* y *Short Pipe*, orquestados de punta a punta con **YANG** y **FastMap**.

---

## 2. Arquitectura SPCOR End-to-End: Del CE al Core y de Regreso

La siguiente arquitectura integra el flujo de etiquetas MPLS L3VPN, las capacidades de Segment Routing, el plano de control modular IOS-XR/NSO y el tratamiento DiffServ QoS en el núcleo.

![Arquitectura SPCOR: MPLS L3VPN, Segment Routing TI-LFA, QoS e IOS-XR / NSO](/illustrations/manuals/ccnp-03-mpls-l3vpn-segment-routing-iosxr-y-qos.svg)

### Ciclo de Vida de un Paquete en MPLS L3VPN

1. **CE Cliente → PE Ingress (Push):** El CE envía un paquete IPv4/IPv6 nativo hacia la subinterfaz asociada a la **VRF** del cliente en el **PE Ingress**. El PE consulta la FIB de esa VRF y aplica una operación **Push** de **dos etiquetas MPLS** (`S=0` en la externa, `S=1` en la interna):
   - **Etiqueta Interna (VPN / Servicio):** Asignada por **MP-BGP** para identificar la VRF y el CE de salida en el PE remoto.
   - **Etiqueta Externa (Transporte):** Asignada por **LDP** o por el **Prefix-SID de Segment Routing** hacia la `Loopback0` del PE Egress.
2. **P Core (Swap / PHP):** Los routers **P** leen exclusivamente la etiqueta externa en su **LFIB** y realizan operaciones **Swap** a velocidad de ASIC. En el penúltimo salto antes del PE destino, **PHP (*Penultimate Hop Popping*)** retira la etiqueta externa (mediante la etiqueta reservada `3` *Implicit Null*) para entregar el paquete solo con la etiqueta VPN.
3. **PE Egress (Pop) → CE Remoto:** El PE de salida recibe la etiqueta VPN restante, identifica la VRF/interfaz de salida en su LFIB, ejecuta **Pop** de la última etiqueta y entrega el paquete IP puro al CE remoto.

---

## 3. Deep-Dive Técnico: L3VPN, Segment Routing (SR-MPLS/SRv6) y TI-LFA

### Anatomía de Control Plane L3VPN: RD, RT y 6VPE

- **Route Distinguisher (RD, 64 bits):** Su única función es resolver el solapamiento de direcciones IP privadas entre distintos clientes (ej. dos bancos usando `10.1.0.0/24`). Prefija los 32 bits IPv4 para crear una dirección **VPNv4 de 96 bits** única en MP-BGP (ej. `65000:101:10.1.0.0/24`). El RD **no** controla quién importa qué rutas.
- **Route Target (RT, Extended Community):** Es el mecanismo de filtrado de topologías. Al exportar rutas de una VRF se adjuntan uno o más `route-target export` (ej. `65000:101`); los PEs remotos solo instalan esas rutas en las VRFs configuradas con el `route-target import` coincidente. Con RTs distintos se implementan topologías *Full-Mesh*, *Hub-and-Spoke* o *Extranets* de servicios compartidos.
- **6VPE (IPv6 over MPLS IPv4 Core):** Permite ofrecer servicios MPLS L3VPN IPv6 utilizando la familia **VPNv6** de MP-BGP entre los PEs, encapsulando el tráfico IPv6 con la misma pila de dos etiquetas sobre un núcleo IPv4 LDP/SR-MPLS sin necesidad de habilitar IPv6 en los routers P.

### Segment Routing: SR-MPLS, SRv6 y TI-LFA (<50 ms)

**LDP** requiere sincronización con el IGP (LDP-IGP Sync) para evitar agujeros negros tras recuperar un enlace, mientras **RSVP-TE** obliga a los routers P a mantener miles de estados de túneles en memoria (*soft-state*). **Segment Routing (SR)** elimina ambos protocolos embebiendo los **SIDs (*Segment Identifiers*)** directamente en las extensiones TLV de **IS-IS** u **OSPF**:
- **Prefix-SID / Node-SID:** Identificador global asignado a la `Loopback0` de cada router dentro del **SRGB (*Segment Routing Global Block*, por defecto `16000–23999`)**. Si un PE tiene índice `101`, su etiqueta global es `16000 + 101 = 16101` en todo el dominio.
- **Adj-SID (*Adjacency SID*):** Etiqueta asignada localmente por cada router a un enlace físico específico desde el bloque dinámico SRLB. Permite a un controlador **PCE** o política **SR-TE** forzar el tráfico por enlaces exactos de baja latencia sin señalización RSVP.
- **TI-LFA (*Topology-Independent Loop-Free Alternate*):** Mientras el LFA tradicional solo protege ~70–80% de las topologías en anillos o mallas asimétricas, TI-LFA garantiza **100% de cobertura topológica** con conmutación inferior a **`50 ms`**. El algoritmo precalcula en el plano de control el **P-Space** (nodos alcanzables desde el router local sin atravesar el enlace/nodo fallido) y el **Q-Space** (nodos desde los cuales el destino es alcanzable sin atravesar el fallo), insertando una *Repair List* mínima (generalmente 1 o 2 SIDs: un Node-SID hacia el borde del espacio P y un Adj-SID hacia el espacio Q) en la FIB de respaldo (*FRR*).
- **SRv6 y uSID:** Evolución nativa sobre IPv6 sin etiquetas MPLS; codifica la lista de segmentos en el **SRH (*Segment Routing Header*)** usando direcciones IPv6 de 128 bits (o micro-segmentos **uSID** de 16 bits empaquetados en una sola dirección IPv6) para integrar funciones de red y programación de rutas a escala Cloud/5G.

| Tecnología de Transporte | Señalización Adicional | Estado en Routers P (Core) | Ingeniería de Tráfico (TE) | Cobertura Fast Reroute (FRR) |
| :--- | :--- | :--- | :--- | :--- |
| **LDP** | Protocolo LDP sobre TCP/UDP `646` | Etiqueta por cada FEC/Loopback | No soporta TE explícito | LFA / rLFA (~75–85% topologías) |
| **MPLS RSVP-TE** | RSVP continuo (*Path/Resv*) | **Alto** (estado por cada LSP) | Sí (CSPF + reserva ancho banda) | FRR Link/Node Protection (~100% manual) |
| **SR-MPLS** | **Ninguna** (extensiones IGP IS-IS/OSPF) | **Nulo** (solo SRGB + Adj-SIDs locales) | **SR-TE Policies** (Color + BSID + PCE) | **TI-LFA (100% automático <50 ms)** |
| **SRv6 / uSID** | **Ninguna** (IGP IPv6 + SRH/uSID) | **Nulo** (reenvío IPv6 LPM estándar) | SRv6 TE Policies nativas | **TI-LFA nativo sobre IPv6 (<50 ms)** |

---

## 4. Cisco IOS-XR, RPL, LPTS, MPLS QoS y Orquestación NSO

### Diferencias Operativas Clave: Cisco IOS-XE vs. Cisco IOS-XR

| Aspecto Operativo | Cisco IOS / IOS-XE | Cisco IOS-XR |
| :--- | :--- | :--- |
| **Arquitectura SO** | Monolítico / Linux con proceso `iosd` | **Microkernel QNX/Linux** con procesos aislados e independientes |
| **Aplicación de Cambios** | Inmediata al pulsar *Enter* | **Commits en 2 fases** (`commit`, `commit confirmed`, `rollback`) |
| **Lenguaje de Políticas** | `route-map` secuencial + `ip prefix-list` | **RPL (`route-policy`)** estructurado con conjuntos (`prefix-set`) y parámetros |
| **Protección Control Plane** | CoPP (*Control Plane Policing*) manual | **LPTS (*Local Packet Transport Services*)** automático en hardware PIFIB |
| **Alta Disponibilidad BGP/IGP** | Graceful Restart / SSO | **NSR (*Non-Stop Routing*)** nativo con replicación de estado TCP entre RPs |

### Modelos MPLS DiffServ QoS: Uniform, Pipe y Short Pipe

Cuando un paquete IP ingresa a la nube MPLS, el router PE debe decidir cómo mapear el **DSCP (6 bits)** del cliente hacia el campo **TC/EXP (3 bits)** del encabezado MPLS, y qué hacer cuando la etiqueta se retira en el PE Egress:

| Modelo MPLS QoS | Comportamiento en PE Ingress | Comportamiento en P Core | Comportamiento en PE Egress | Caso de Uso Típico |
| :--- | :--- | :--- | :--- | :--- |
| **Uniform** | Copia/mapea DSCP del cliente → **MPLS EXP** | Lee y puede remarcar EXP si hay congestión | **Sobrescribe el DSCP del cliente** con el valor del último EXP recibido | Red corporativa cerrada donde el proveedor gestiona la QoS extremo a extremo |
| **Pipe** | Mantiene DSCP original intacto; impone **MPLS EXP** del proveedor | Opera exclusivamente sobre MPLS EXP | **Preserva DSCP del cliente**, pero encola en la interfaz de salida hacia el CE usando el **EXP del proveedor** | Servicios VPN comerciales con SLA propio del ISP independiente del cliente |
| **Short Pipe** | Mantiene DSCP original intacto; impone **MPLS EXP** del proveedor | Opera exclusivamente sobre MPLS EXP (PHP preserva EXP hasta el PE) | **Preserva DSCP del cliente** y encola hacia el CE usando el **DSCP original del cliente** | Clientes empresariales que confían en su propia clasificación QoS hacia sus sucursales |

Además, en redes modernas de Capa 2 Carrier (**L2VPN EVPN**), MP-BGP EVPN reemplaza el antiguo **VPLS** (que dependía de pseudowires full-mesh LDP e inundación MAC), permitiendo balanceo activo-activo (**All-Active Multi-Homing**) hacia clientes dual-homed mediante **ESI (*Ethernet Segment Identifier*)** y prevención de bucles por *Split-Horizon* basado en etiqueta ESI.

---

## 5. Configuraciones Completas y Salidas de Verificación (Cisco IOS-XR)

### Bloque 1: IOS-XR MPLS L3VPN, VRF, MP-BGP y Política RPL

```cisco
! === PE-1 (Cisco IOS-XR) ===
prefix-set PS-RFC1918
  10.0.0.0/8 le 32,
  172.16.0.0/12 le 32,
  192.168.0.0/16 le 32
end-set
!
extcommunity-set rt RT-BANCO-A
  65000:101
end-extcommunity-set
!
route-policy RPL-CE-IN($LP_VALUE)
  if destination in PS-RFC1918 then
    set local-preference $LP_VALUE
    set med 10
    pass
  else
    drop
  endif
end-policy
!
route-policy RPL-PASS-ALL
  pass
end-policy
!
vrf BANCO_A
 address-family ipv4 unicast
  import route-target
   65000:101
  !
  export route-target
   65000:101
  !
 !
!
interface GigabitEthernet0/0/0/1.101
 description ENLACE-CE-BANCO-A-SEDE1
 vrf BANCO_A
 ipv4 address 172.31.1.1 255.255.255.252
 encapsulation dot1q 101
!
router bgp 65000
 bgp router-id 10.255.0.11
 address-family ipv4 unicast
 !
 address-family vpnv4 unicast
  retain route-target all
 !
 neighbor 10.255.0.100
  remote-as 65000
  description ROUTE-REFLECTOR-CORE
  update-source Loopback0
  address-family vpnv4 unicast
  !
 !
 vrf BANCO_A
  rd 65000:101
  address-family ipv4 unicast
   redistribute connected
  !
  neighbor 172.31.1.2
   remote-as 65101
   bfd fast-detect
   address-family ipv4 unicast
    route-policy RPL-CE-IN(200) in
    route-policy RPL-PASS-ALL out
   !
  !
 !
!
commit confirmed 120
! (Si se verifica conectividad en <120s, ejecutar 'commit' para confirmar definitivamente)
```

Verificación en plano de control VPNv4 y tabla VRF en IOS-XR:

```text
RP/0/RP0/CPU0:PE-1# show bgp vpnv4 unicast vrf BANCO_A
BGP router identifier 10.255.0.11, local AS number 65000
Status codes: s suppressed, d damped, h history, * valid, > best
Route Distinguisher: 65000:101 (default for vrf BANCO_A)
*>  10.10.1.0/24       172.31.1.2               10    200      0 65101 i
*>i 10.20.2.0/24       10.255.0.12               0    200      0 65102 i

RP/0/RP0/CPU0:PE-1# show cef vrf BANCO_A 10.20.2.0/24 detail
10.20.2.0/24, version 48, internal 0x5000001 0x0 (ptr 0x78a12410)
 local adjacency to 10.0.12.2
  via 10.255.0.12/32, 4 dependencies, recursive [flags 0x6000]
   path-idx 0 NHID 0x0 [0x78a09200 0x0]
   recursion-via-/32
   next hop VRF - 'default', table - 0xe0000000
   next hop 10.255.0.12/32 via 16012/0/21
    next hop 10.0.12.2/32 Gi0/0/0/0 labels imposed {16012 24008}
```

### Bloque 2: Segment Routing SR-MPLS + IS-IS + TI-LFA en IOS-XR

```cisco
! === Configuracion SR-MPLS con SRGB 16000-23999 y TI-LFA <50ms ===
segment-routing
 global-block 16000 23999
!
router isis CORE_SP
 is-type level-2-only
 net 49.0001.0102.5500.0011.00
 nsr
 log adjacency changes
 address-family ipv4 unicast
  metric-style wide
  mpls traffic-eng level-2-only
  mpls traffic-eng router-id Loopback0
  segment-routing mpls
 !
 interface Loopback0
  passive
  address-family ipv4 unicast
   prefix-sid index 11
  !
 !
 interface GigabitEthernet0/0/0/0
  point-to-point
  bfd minimum-interval 15
  bfd multiplier 3
  bfd fast-detect ipv4
  address-family ipv4 unicast
   fast-reroute per-prefix
   fast-reroute per-prefix ti-lfa
  !
 !
!
commit
```

Verificación de tabla de segmentos, protección TI-LFA y LPTS en hardware:

```text
RP/0/RP0/CPU0:PE-1# show isis segment-routing label-table
IS-IS CORE_SP Label Table
Label    Prefix                 Interface
-------  ---------------------  ---------
16011    10.255.0.11/32         Loopback0 (local)
16012    10.255.0.12/32         Gi0/0/0/0

RP/0/RP0/CPU0:PE-1# show route 10.255.0.12/32 detail | include backup
    10.0.12.2, from 10.255.0.12, via GigabitEthernet0/0/0/0, Protected
      Backup (TI-LFA): via 10.0.13.2, via GigabitEthernet0/0/0/2

RP/0/RP0/CPU0:PE-1# show lpts pifib hardware police location 0/0/CPU0 | include BGP|ISIS
FlowType               Policer  Cur.Rate   Accepts        Drops
---------------------- -------- ---------- -------------- --------------
BGP-known              102      2500       481203         0
ISIS-known             118      1500       1294812        0
```

### Bloque 3: MPLS QoS (Short Pipe) y Modelo de Servicio YANG en Cisco NSO

```cisco
! === Politica MPLS DiffServ en PE Ingress (Cliente DSCP -> MPLS EXP) ===
class-map match-any CM-VOZ-EF
 match dscp ef
end-class-map
!
class-map match-any CM-CRITICO-AF31
 match dscp af31 af32
end-class-map
!
policy-map PM-INGRESS-CE-TO-CORE
 class CM-VOZ-EF
  set mpls experimental imposition 5
  police rate percent 20
 !
 class CM-CRITICO-AF31
  set mpls experimental imposition 3
 !
 class class-default
  set mpls experimental imposition 0
 !
end-policy-map
!
! === Politica Core Egress en interfaz hacia P Core (Scheduler EXP) ===
class-map match-any CM-EXP5
 match mpls experimental topmost 5
end-class-map
!
policy-map PM-CORE-EGRESS
 class CM-EXP5
  priority level 1
  police rate percent 30
 !
 class class-default
  bandwidth remaining percent 70
  random-detect exp 0 40 ms 120 ms
 !
end-policy-map
```

Plantilla conceptual de payload RESTCONF hacia **Cisco NSO** para aprovisionar un nuevo cliente L3VPN de manera atómica:

```yaml
# Payload YANG/RESTCONF hacia Cisco NSO (FastMap Service Model)
l3vpn-service:
  vpn-id: "BANCO_A"
  route-distinguisher: "65000:101"
  route-target: "65000:101"
  endpoints:
    - pe-router: "PE-1-IOSXR"
      interface: "GigabitEthernet0/0/0/1.101"
      ce-ip: "172.31.1.2"
      ce-asn: 65101
      qos-profile: "PLATINUM-SHORT-PIPE"
      bfd-enabled: true
```

---

## 6. Escenario Práctico Resuelto: Migración sin Corte de LDP a SR-MPLS con TI-LFA y Falla de QoS

**Contexto:** Un operador regional opera un anillo metropolitano de 8 nodos P/PE ejecutando IS-IS + LDP clásico y desea migrar a **Segment Routing SR-MPLS con TI-LFA** sin interrumpir el tráfico L3VPN de clientes bancarios. Adicionalmente, tras conectar un nuevo CE corporativo en `PE-1`, el tráfico de telefonía IP (marcado por el cliente con `DSCP EF = 46`) llega al CE remoto degradado y remarcado a `DSCP 0 (Best Effort)`.

**Resolución Paso a Paso:**
1. **Migración Segura de LDP a SR-MPLS (Sin Pérdida de Paquetes):**
   - No se debe apagar LDP de golpe mientras existen nodos que aún no anuncian Prefix-SIDs. Primero se despliega `segment-routing global-block 16000 23999` y los `prefix-sid` en IS-IS en todos los routers (en este momento **LDP sigue siendo el plano de datos preferido** por menor Distancia Administrativa de etiqueta).
   - Si algún router legado aún no soporta SR, un router adyacente actúa como **Segment Routing Mapping Server (SRMS)** anunciando Prefix-SIDs en su nombre para mantener interoperabilidad SR-LDP.
   - Una vez validado `show isis segment-routing label-table` en los 8 nodos, se activa `segment-routing mpls sr-prefer` en cada router uno por uno (con `commit confirmed`), moviendo las rutas L3VPN hacia el plano de datos SR-MPLS y activando las rutas de respaldo **TI-LFA** en `<50 ms`. Finalmente se retira LDP.
2. **Diagnóstico del Fallo de QoS (`DSCP EF` degradado a `0`):**
   - Al inspeccionar `PE-1` (Ingress) y `PE-2` (Egress) se descubre que `PM-INGRESS-CE-TO-CORE` estaba aplicando erróneamente `set mpls experimental topmost` en lugar de `imposition` o tenía un modelo **Uniform** implícito en la plataforma donde, al ocurrir **PHP** en el penúltimo router `P`, el comportamiento por defecto o una política mal configurada de salida sobreescribía el DSCP interno al retirar la etiqueta o no mapeaba `EXP 5` en el PE Egress.
   - **Corrección:** En `PE-1` se aplica `set mpls experimental imposition 5` (para marcar el encabezado MPLS que se inserta manteniendo intacto el `DSCP EF` del paquete IP subyacente). En el enlace Core `P` se configura `PM-CORE-EGRESS` con `priority level 1` para `EXP 5`. Y en `PE-2` (Egress hacia el CE destino) se implementa modelo **Short Pipe**: el router lee directamente el `DSCP EF` original del paquete IP tras el `Pop` y lo encola en la cola de baja latencia (`LLQ`) hacia el CE remoto, restaurando el Jitter por debajo de `5 ms`.

---

## 7. Errores Comunes y Troubleshooting en Producción

1. **Agujero negro MPLS (*Blackhole*) por desincronización IGP–LDP:** Cuando un enlace físico se recupera, IS-IS/OSPF converge en milisegundos antes de que la sesión TCP de LDP intercambie sus etiquetas. Durante esos segundos, el router envía tráfico etiquetado hacia un vecino que aún no tiene la etiqueta o viceversa, provocando caída total de tráfico VPN. **Solución:** Configurar **`mpls ldp sync`** en IS-IS/OSPF (mantiene la métrica IGP al máximo hasta que LDP converja) o migrar a **Segment Routing SR-MPLS**, donde el problema desaparece por diseño al viajar los SIDs dentro del mismo LSP/LSA del IGP.
2. **Etiqueta VPN visible pero tráfico bloqueado por falta de etiqueta de transporte (`unlabeled`):** En `show cef vrf ...` aparece `labels imposed {24008}` (solo 1 etiqueta) en lugar de `{16012 24008}` (2 etiquetas). Esto indica que la `Loopback0` del PE destino fue resumida (*summarized*) en el IGP o anunciada con máscara distinta de `/32`, rompiendo la asignación LDP/SR-MPLS. **Solución:** Prohibir la sumarización de las `Loopback0` de los PEs en el IGP del núcleo; deben existir como `/32` exactas.
3. **Configurar `commit` sin `confirmed` en cambios remotos de BGP/IGP en IOS-XR:** Un error en un `route-policy` RPL puede cortar la sesión BGP/SSH hacia el equipo en campo sin posibilidad de acceso físico. **Solución:** Usar siempre `commit confirmed <segundos>` durante ventanas de cambio sobre plano de control y verificar `show configuration commit changes last 1`.
4. **Olvidar `end-policy` / `pass` en RPL de IOS-XR:** A diferencia de `route-map` donde una cláusula vacía puede tener comportamiento implícito distinto según el contexto, en RPL todo prefijo que no encuentre explícitamente un `pass` o `done` cae en un **`drop` implícito** al final de la política. **Solución:** Verificar siempre el flujo lógico con `show rpl route-policy <nombre>` y agregar `else drop` o `pass` explícitos.
5. **Policing silencioso en LPTS durante tormentas de BGP o BFD:** Si se agregan cientos de vecinos BGP o sesiones BFD agresivas sin revisar los límites por defecto de hardware en **LPTS**, paquetes legítimos pueden ser descartados en el policer de la tarjeta de línea causando caídas intermitentes (*flapping*). **Verificación:** Inspeccionar periódicamente la columna `Drops` en `show lpts pifib hardware police`.
6. **MTU MPLS insuficiente en enlaces P/PE:** Dos etiquetas MPLS añaden `8 bytes` (y tres o cuatro etiquetas en SR-TE / TI-LFA añaden `12–16 bytes`; L2VPN pseudowire añade `18–22 bytes` extra). Si la interfaz core sigue en `mtu 1500`, paquetes de `1500 bytes` con bit DF se perderán dentro del núcleo MPLS. **Solución:** Configurar al menos `mtu 1530–9216` en todas las interfaces troncales del proveedor.

---

## 8. Checklist de Dominio y Verificación Rápida

- [ ] **Arquitectura L3VPN:** Puedes explicar exactamente el rol de `RD` (unicidad VPNv4/VPNv6 de 96 bits), `RT` (política import/export), etiqueta de Transporte (P-core) y etiqueta VPN (PE-egress), así como el efecto de **PHP (Label 3)**.
- [ ] **6VPE:** Sabes transportar tráfico IPv6 de clientes mediante MP-BGP VPNv6 sobre un core exclusivamente IPv4 MPLS/SR.
- [ ] **Segment Routing & TI-LFA:** Dominas el cálculo de etiqueta con `SRGB + Index`, la diferencia entre `Prefix-SID` y `Adj-SID`, y cómo TI-LFA alcanza `100%` de cobertura `<50 ms` usando `P-Space` y `Q-Space`.
- [ ] **Operación IOS-XR Segura:** Aplicas cambios con `commit confirmed`, consultas historial con `show configuration commit list` y redactas políticas reutilizables en **RPL** (`prefix-set`, `extcommunity-set`, `pass`/`drop`).
- [ ] **MPLS QoS & Protecciones:** Distingues con precisión cuándo aplicar modelos **Uniform**, **Pipe** o **Short Pipe**, y verificas `show lpts pifib hardware police` junto con `BFD` y `NSR`.
- [ ] **Automatización NSO:** Comprendes cómo Cisco NSO traduce modelos **YANG** declarativos en configuraciones multi-vendor transaccionales sobre su base **CDB** mediante **FastMap**.
