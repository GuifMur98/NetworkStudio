---
title: "Diseño de Redes de Proveedor de Servicios: Fundamentos de MPLS y BGP"
order: 3
category: "Service Provider"
description: "Manual introductorio a la arquitectura de Carrier Networks (CCNP 350-501 SPCOR): conmutación por etiquetas MPLS, routers P y PE, VRF-lite, BGP de frontera y principios de L3VPN."
readTimeMinutes: 50
---

# Manual Técnico: Diseño de Redes de Proveedor (Service Provider)

## 1. Propósito Operativo de las Redes Carrier-Grade

A diferencia de una red empresarial —diseñada para conectar departamentos internos hacia servicios centralizados o Internet—, la red de un **Proveedor de Servicios (ISP / Carrier)** es un negocio de transporte multi-inquilino (*multi-tenant*). Una operadora debe cursar simultáneamente el tráfico de miles de empresas, operadores móviles y usuarios residenciales sobre una misma infraestructura óptica y de enrutamiento de alta capacidad, cumpliendo Acuerdos de Nivel de Servicio (**SLA**) estrictos de latencia, disponibilidad (`99.999 %`) y aislamiento criptográfico o lógico absoluto.

Este aislamiento implica que dos bancos distintos conectados al mismo proveedor pueden utilizar exactamente el mismo direccionamiento IPv4 privado (`10.0.0.0/8` o `192.168.1.0/24`) en sus sucursales sin que exista conflicto en el núcleo ni fuga de paquetes entre clientes. Este manual aborda la arquitectura troncal descrita en **CCNP Service Provider (350-501 SPCOR)**: roles **CE, PE y P**, el plano de datos y control de **MPLS**, virtualización **VRF / MP-BGP L3VPN**, atributos avanzados de **BGP** y la transición moderna hacia **Segment Routing (SR-MPLS)**.

---

## 2. Arquitectura Carrier Core: Roles CE, PE y P

El principio maestro del diseño *Service Provider* consiste en mantener un **núcleo libre de BGP (*BGP-Free Core*)**. Los routers centrales solo conmutan etiquetas a velocidad de línea mientras toda la complejidad de servicios, VPNs y políticas de cliente se concentra en los bordes.

![Arquitectura Service Provider Core MPLS/SR-MPLS, Edge PE VRF y Peering BGP](/illustrations/manuals/diseno-redes-proveedor.svg)

### Desglose de Roles en la Topología del Proveedor

1. **CE (*Customer Edge*):** Router o firewall instalado en la sede del cliente. Desconoce por completo MPLS, VRFs o la topología interna del proveedor; simplemente intercambia rutas IP nativas con el PE mediante rutas estáticas, eBGP o un protocolo IGP.
2. **PE (*Provider Edge*):** Router de frontera del ISP conectado físicamente a múltiples CEs. Es el nodo de mayor densidad lógica: instancia una tabla **VRF** independiente por cada cliente VPN, ejecuta **MP-BGP** con otros PEs (o *Route Reflectors*) para intercambiar rutas VPNv4/VPNv6, inserta la pila de etiquetas MPLS (**Push**) hacia el núcleo y retira etiquetas de servicio (**Pop**) al entregar tráfico hacia sus CEs.
3. **P (*Provider Core Router*):** Routers de altísima capacidad en el núcleo dorsal (*Backbone*). **No almacenan la tabla completa de Internet ni rutas privadas de clientes.** Únicamente ejecutan un IGP interno (IS-IS u OSPF) para alcanzar las direcciones `Loopback0` de los PEs y un protocolo de distribución de etiquetas (LDP o Segment Routing) para conmutar paquetes en su tabla **LFIB** mediante operaciones **Swap**.

---

## 3. Deep-Dive Técnico: MPLS, Pila de Etiquetas y L3VPN

El enrutamiento IP tradicional obliga a cada router del camino a realizar una búsqueda compleja de *Longest Prefix Match* sobre tablas BGP de más de 950,000 prefijos en Internet. **MPLS (*Multi-Protocol Label Switching*, RFC 3031)** sustituye esa búsqueda en el núcleo anteponiendo una cabecera compacta de **32 bits (4 bytes)** entre la cabecera de Capa 2 (`EtherType 0x8847` para Unicast) y la cabecera IP de Capa 3.

### Anatomía del Encabezado MPLS (*Shim Header*)

- **Label (20 bits):** Identificador numérico de `0` a `1,048,575` con significado **estrictamente local** entre dos vecinos MPLS. Las etiquetas `0–15` están reservadas (por ejemplo, `Label 3` = *Implicit Null* para PHP).
- **TC / EXP (*Traffic Class*, 3 bits):** Transporta la prioridad de Calidad de Servicio (QoS) en el núcleo sin necesidad de leer el campo DSCP de la cabecera IP encapsulada.
- **S (*Bottom of Stack*, 1 bit):** Vale `0` si existen más etiquetas debajo y `1` en la última etiqueta antes de la cabecera IP. En **MPLS L3VPN** siempre viajan **dos etiquetas apiladas**:
  - **Etiqueta Externa (Transporte / LDP o SR-SID):** Indica a los routers P cómo alcanzar la `Loopback0` del PE remoto. Cambia en cada salto (*Swap*).
  - **Etiqueta Interna (Servicio / VPN asignada por MP-BGP):** Identifica exactamente a qué **VRF** del PE destino pertenece el paquete. Permanece invisible para los routers P y no cambia hasta llegar al PE de salida.
- **TTL (*Time to Live*, 8 bits):** Se decrementa en cada salto MPLS para evitar bucles de conmutación.

### Operaciones del Plano de Datos (LIB vs LFIB)

| Operación MPLS | Dónde Ocurre | Acción sobre la Pila de Etiquetas | Tabla Consultada |
| :--- | :--- | :--- | :--- |
| **Push (Impose)** | Router **PE de ingreso** | Recibe paquete IP del CE, agrega Etiqueta VPN (abajo) + Etiqueta Transporte (arriba) | **FIB de la VRF** del cliente |
| **Swap** | Routers **P del núcleo** | Reemplaza la etiqueta superior entrante por la etiqueta asignada por el siguiente salto hacia el PE destino | **LFIB** (*Label Forwarding Information Base*) |
| **Pop (Disposition)** | Penúltimo router P (**PHP**) y **PE de egreso** | El penúltimo router retira la etiqueta externa (**Penultimate Hop Popping**) cuando recibe etiqueta `3` (*Implicit Null*) para ahorrar al PE destino una doble consulta; el PE destino retira la etiqueta VPN y entrega IP al CE | **LFIB** → **FIB VRF** |

---

## 4. Virtualización VRF, Route Distinguisher y Route Targets

Una **VRF (*Virtual Routing and Forwarding*)** virtualiza la tabla de enrutamiento (RIB) y reenvío (CEF/FIB) dentro de un mismo router físico PE. Para que las rutas privadas idénticas de dos clientes distintos no colisionen al transportarse por una única sesión **MP-BGP** entre PEs, se introducen dos conceptos fundamentales que nunca deben confundirse:

1. **RD (*Route Distinguisher*, 64 bits):** Prefijo único (ej. `65000:100`) que se antepone a la dirección IPv4 de 32 bits (`192.168.1.0/24`) para crear una dirección **VPNv4 de 96 bits** globalmente única (`65000:100:192.168.1.0/24`). **Su única función es hacer únicos los prefijos solapados**; no controla qué rutas se importan en qué VRFs.
2. **RT (*Route Target*, 64 bits):** Atributo *Extended Community* de BGP que controla la **topología y política de importación/exportación** entre VRFs (`route-target export` añade la etiqueta al anunciar; `route-target import` acepta rutas que porten esa etiqueta). Permite construir fácilmente VPNs *Full-Mesh*, *Hub-and-Spoke* o extranets compartidas entre dos empresas.

### Configuración Completa de PE MPLS L3VPN (VRF + OSPF/LDP + MP-BGP)

```cisco
! 1. Definir VRF con RD único y política Route Target
ip vrf CLIENTE_BANCO
 rd 65000:100
 route-target export 65000:100
 route-target import 65000:100

! 2. Asociar interfaz hacia CE del cliente (la orden de ip vrf forwarding borra IPs previas)
interface GigabitEthernet0/0/1
 description Enlace hacia CE Sede Central Banco
 ip vrf forwarding CLIENTE_BANCO
 ip address 10.1.1.1 255.255.255.252
 no shutdown

! 3. Plano Core: IGP OSPF + LDP en enlace hacia router P
interface Loopback0
 ip address 10.255.255.1 255.255.255.255

interface GigabitEthernet0/0/0
 description Core hacia P1
 ip address 172.16.0.1 255.255.255.252
 mpls ip

router ospf 1
 router-id 10.255.255.1
 mpls ldp autoconfig
 network 10.255.255.1 0.0.0.0 area 0
 network 172.16.0.0 0.0.0.3 area 0

! 4. MP-BGP entre PE1 (10.255.255.1) y PE2 (10.255.255.2) + Peering con CE
router bgp 65000
 bgp router-id 10.255.255.1
 bgp log-neighbor-changes
 neighbor 10.255.255.2 remote-as 65000
 neighbor 10.255.255.2 update-source Loopback0
 !
 address-family vpnv4
  neighbor 10.255.255.2 activate
  neighbor 10.255.255.2 send-community extended
 exit-address-family
 !
 address-family ipv4 vrf CLIENTE_BANCO
  neighbor 10.1.1.2 remote-as 65100
  neighbor 10.1.1.2 activate
 exit-address-family
```

Salida real de verificación en el PE:

```text
PE1# show mpls ldp neighbor
    Peer LDP Ident: 10.255.255.10:0; Local LDP Ident 10.255.255.1:0
        TCP connection: 10.255.255.10.646 - 10.255.255.1.38412
        State: Oper; Msgs sent/rcvd: 142/140; Downstream

PE1# show bgp vpnv4 unicast vrf CLIENTE_BANCO
   Network          Next Hop            Metric LocPrf Weight Path
Route Distinguisher: 65000:100 (default for vrf CLIENTE_BANCO)
*>  192.168.10.0     10.1.1.2                 0             0 65100 i
*>i 192.168.20.0     10.255.255.2             0    100      0 65200 i
```

---

## 5. BGP (Border Gateway Protocol) y Proceso de Selección de Mejor Ruta

BGPv4 (RFC 4271) opera sobre **TCP puerto 179**, manteniendo tablas globales sin inundaciones periódicas (solo envía actualizaciones incrementales). Se divide en:
- **eBGP (*External BGP*):** Entre Sistemas Autónomos distintos. Distancia Administrativa **20**. Al cruzar entre ASs, el `Next-Hop` cambia por defecto a la IP del anunciante, el AS local se añade al `AS-Path` y el TTL por defecto es `1` (requiere `ebgp-multihop` si hay peering entre Loopbacks).
- **iBGP (*Internal BGP*):** Dentro del mismo AS. Distancia Administrativa **200**. Por su regla de prevención de bucles (*Split Horizon iBGP*), una ruta aprendida de un vecino iBGP **nunca se reanuncia a otro vecino iBGP**, exigiendo una malla completa (*Full Mesh* de $N(N-1)/2$ sesiones) o el despliegue jerárquico de **Route Reflectors (RR)** / Confederaciones.

### Orden Estricto de Selección de Mejor Camino BGP (Atributos Clave)

Cuando un router recibe múltiples rutas válidas y sincronizadas hacia un mismo prefijo, desempata siguiendo esta cascada exacta (nemotecnia clásica **W-L-O-A-O-M-e**):

| Orden | Atributo BGP | Criterio de Preferencia | Ámbito y Caso de Uso en Ingeniería |
| :--- | :--- | :--- | :--- |
| **1** | **Weight** | **Mayor** gana (defecto `0` aprendido, `32768` local) | Propietario Cisco; **local al router**, no se propaga a ningún vecino |
| **2** | **Local Preference** | **Mayor** gana (defecto `100`) | Propagado por todo el AS por iBGP; controla el **tráfico saliente** del ISP |
| **3** | **Locally Originated** | Ruta creada localmente (`network`/`aggregate`) gana | Prefiere prefijos propios frente a aprendidos de terceros |
| **4** | **AS-Path** | **Menor** longitud de saltos AS gana | Manipulado mediante *AS-Path Prepending* para influir en **tráfico entrante** |
| **5** | **Origin Code** | `IGP (i)` < `EGP (e)` < `Incomplete (?)` | Distingue si la ruta se inyectó con `network` (`i`) o `redistribute` (`?`) |
| **6** | **MED (Metric)** | **Menor** gana (defecto `0`) | Sugiere a un AS vecino con múltiples enlaces qué punto de entrada preferir |
| **7** | **eBGP sobre iBGP** | **eBGP** gana sobre iBGP | Favorece salidas directas (*Hot-Potato Routing*) sobre tránsito interno |
| **8** | **IGP Metric al Next-Hop** | **Menor** coste IGP hacia el `BGP Next-Hop` | Desempata hacia el punto de salida topológicamente más cercano |

### Política de Tráfico Saliente y Entrante en BGP de Frontera (Cisco IOS)

```cisco
! Manipular Local Preference (tráfico saliente) y AS-Path Prepending (tráfico entrante)
ip prefix-list PFX-PREF-PRIMARIO seq 10 permit 198.51.100.0/24
!
route-map RM-ISP-PRIMARIO-IN permit 10
 match ip address prefix-list PFX-PREF-PRIMARIO
 set local-preference 200
route-map RM-ISP-PRIMARIO-IN permit 20
 set local-preference 150
!
route-map RM-ISP-BACKUP-OUT permit 10
 set as-path prepend 65100 65100 65100
!
router bgp 65100
 neighbor 203.0.113.1 remote-as 3356
 neighbor 203.0.113.1 route-map RM-ISP-PRIMARIO-IN in
 neighbor 203.0.113.5 remote-as 174
 neighbor 203.0.113.5 route-map RM-ISP-BACKUP-OUT out
```

Salida de verificación en tabla BGP (`*> ` indica ruta válida y seleccionada como mejor camino):

```text
EDGE-RTR# show ip bgp 198.51.100.0/24
BGP routing table entry for 198.51.100.0/24, version 14
Paths: (2 available, best #1, table default)
  3356
    203.0.113.1 from 203.0.113.1 (203.0.113.1)
      Origin IGP, localpref 200, valid, external, best
  174
    203.0.113.5 from 203.0.113.5 (203.0.113.5)
      Origin IGP, localpref 100, valid, external
```

---

## 6. Evolución Moderna: Segment Routing (SR-MPLS y SRv6)

Durante dos décadas, operar MPLS exigió mantener tres planos de control acoplados: un IGP (IS-IS u OSPF) para conectividad, **LDP** para distribución de etiquetas de mejor esfuerzo y **RSVP-TE** para túneles de ingeniería de tráfico (manteniendo estado por cada túnel en cada router P del núcleo, lo cual limita la escalabilidad).

**Segment Routing (SR)** simplifica radicalmente la arquitectura eliminando por completo LDP y RSVP-TE:
1. **El propio IGP distribuye las etiquetas:** Extensiones de **IS-IS** u **OSPF** anuncian directamente los **Segment IDs (SIDs)** globales (**Prefix-SID**, unívoco por nodo dentro del bloque **SRGB**) y locales (**Adjacency-SID**, identifica un enlace concreto).
2. **Source Routing (*Stateless Core*):** El router PE de entrada codifica toda la trayectoria deseada (por ejemplo, *"pasa por P2, cruza el enlace de baja latencia hacia P5 y entrega en PE2"*) como una **lista ordenada de etiquetas SID** en la cabecera del paquete. Los routers P del núcleo ya no almacenan estado por túnel: simplemente leen la etiqueta superior y la ejecutan.
3. **TI-LFA (*Topology Independent Loop-Free Alternate*):** Combinado con SR, garantiza protección automática contra fallos de enlace o nodo en **menos de 50 milisegundos** sin depender de topologías específicas ni de túneles RSVP precalculados.

---

## 7. Caso Práctico Resuelto: Agujero Negro (*Blackhole*) en Tráfico VPNv4 por Falta de Etiqueta LDP

**Síntoma:** En una red MPLS L3VPN, `PE1` y `PE2` tienen su sesión MP-BGP `VPNv4` en estado `Established` y ambos ven las rutas privadas del cliente (`192.168.10.0/24` y `192.168.20.0/24`) en `show bgp vpnv4 unicast all`. Sin embargo, ningún paquete `ping vrf CLIENTE_BANCO 192.168.20.1` logra cruzar el núcleo.

**Diagnóstico paso a paso:**
1. En `PE1`, ejecuta `show ip cef vrf CLIENTE_BANCO 192.168.20.0 detail`. Observa el resultado: aparece la etiqueta VPN (`label 24`), pero el salto de transporte muestra **`no label`** o **`unlabeled`** hacia `10.255.255.2`.
2. Ejecuta `show mpls ldp neighbor` en el router `P1` intermedio: falta la adyacencia LDP hacia `PE2`, o bien `PE2` anunció su `Loopback0` como `/24` en lugar de `/32`, o alguien olvidó `mpls ip` en una interfaz física entre `P1` y `PE2`.
3. **¿Por qué ocurre el *blackhole*?** Porque `P1` recibe el paquete con etiqueta VPN de `PE1` o sin etiqueta de transporte, y al no tener LSP MPLS completo hacia `10.255.255.2`, intenta buscar `192.168.20.1` en su tabla global (donde no existe, ya que `P1` es *BGP-Free Core*) y lo descarta.
4. **Solución:** Verificar conectividad IGP hacia `Loopback0/32` (`ping 10.255.255.2`), activar `mpls ip` / `mpls ldp autoconfig` en todos los enlaces P–PE y reconfirmar con `show mpls forwarding-table 10.255.255.2` que existe un LSP completo extremo a extremo.

---

## 8. Errores Comunes y Troubleshooting en Producción

1. **Usar `ip route` estático hacia el siguiente salto en lugar de IGP para `Loopback0` en MPLS:** LDP asigna etiquetas por defecto para rutas `/32` aprendidas por IGP. Una configuración errónea de máscaras (`Loopback0` con `/24` en OSPF anunciado como stub sin `ip ospf network point-to-point`) genera discrepancias de prefijo entre OSPF (`/32`) y LDP (`/24`), rompiendo el LSP.
2. **Olvidar `update-source Loopback0` en sesiones iBGP/MP-BGP:** Sin este comando, el router intenta abrir TCP 179 usando la IP de la interfaz física saliente, lo que hace que el vecino rechace la sesión o la haga caer ante cualquier corte de un enlace físico redundante.
3. **Olvidar `send-community extended` en `address-family vpnv4`:** Si desactivas o pierdes la propagación de *Extended Communities*, los **Route Targets** nunca llegan al PE remoto y las rutas VPNv4 recibidas son descartadas silenciosamente por no coincidir con ningún `route-target import`.
4. **No habilitar MTU ampliada (*Baby Giant / Jumbo Frames*) en el núcleo MPLS:** Cada etiqueta MPLS suma 4 bytes (8 bytes en L3VPN con 2 etiquetas, o más con Segment Routing/L2VPN). Si las interfaces físicas P/PE mantienen `MTU 1500` estricto mientras el cliente envía tramas de 1500 bytes sin fragmentar (`DF=1`), el núcleo descartará paquetes grandes. Configura siempre **`mtu 1530`** o **`mtu 9000`** en todos los enlaces del core MPLS.

---

## 9. Checklist de Dominio y Verificación Rápida

- [ ] Explico con precisión la separación de funciones entre **CE** (cliente), **PE** (VRFs + MP-BGP + Push/Pop) y **P** (*BGP-Free Core* + Swap LFIB).
- [ ] Describo los 4 campos de la etiqueta MPLS (`Label 20b`, `TC 3b`, `S 1b`, `TTL 8b`) y el porqué de la doble pila en L3VPN.
- [ ] Diferencio sin confusión **Route Distinguisher** (unicidad de rutas solapadas) de **Route Target** (política de importación/exportación).
- [ ] Memorizo y aplico en orden el algoritmo BGP de selección de ruta (**Weight → Local Pref → Originate → AS-Path → Origin → MED → eBGP/iBGP → IGP Cost**).
- [ ] Comprendo cómo **Segment Routing (SR-MPLS)** elimina LDP y RSVP-TE trasladando la lista de segmentos al nodo de ingreso.
