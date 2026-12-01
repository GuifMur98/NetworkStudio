---
title: "Diseño de Redes de Proveedor de Servicios: Fundamentos de MPLS y BGP"
order: 3
category: "Service Provider"
description: "Manual introductorio a la arquitectura de Carrier Networks (CCNP 350-501 SPCOR): conmutación por etiquetas MPLS, routers P y PE, VRF-lite, BGP de frontera y principios de L3VPN."
readTimeMinutes: 35
---

# Manual Técnico: Diseño de Redes de Proveedor (Service Provider)

## 1. La Arquitectura de una Red de Telecomunicaciones (Carrier Core)

Las redes de los proveedores de servicios (ISPs y operadoras de telecomunicaciones) difieren radicalmente de las redes de campus empresarial. Un proveedor debe transportar el tráfico de **miles de clientes corporativos diferentes** sobre una única infraestructura física compartida, garantizando que el tráfico de una empresa sea 100% invisible para las demás y ofreciendo acuerdos de nivel de servicio (**SLA**) estrictos.

```text
[ Red Cliente A ] ---> [ PE 1 ] =================================== [ PE 2 ] ---> [ Red Cliente A ]
                       /      \                                     /      \
                      /        \     Núcleo MPLS de Alta Velocidad /        \
[ Red Cliente B ] ---+          [ P 1 ] ------------------ [ P 2 ] +          +--> [ Red Cliente B ]
```

### Roles de Dispositivos en la Red del Proveedor:
1. **CE (Customer Edge)**: Router o switch situado en las instalaciones del cliente. No tiene conocimiento de MPLS ni de la red interna del ISP; solo intercambia rutas con el proveedor mediante una ruta estática, BGP o un protocolo IGP.
2. **PE (Provider Edge)**: Router de borde del ISP conectado físicamente a los CEs de los clientes. Es el equipo más complejo: ejecuta **VRF (Virtual Routing and Forwarding)** para aislar a cada cliente, asigna etiquetas MPLS de servicio e intercambia rutas con otros PEs mediante **MP-BGP (Multiprotocol BGP)**.
3. **P (Provider Core Router)**: Routers situados en el núcleo ultra-rápido del ISP. **No tienen rutas de los clientes ni tablas de enrutamiento de Internet completas**. Su única tarea es conmutar paquetes a velocidades de terabits basándose exclusivamente en **etiquetas MPLS** (Label Swapping).

---

## 2. Conmutación por Etiquetas: MPLS (Multi-Protocol Label Switching)

El enrutamiento IP tradicional requiere que cada router intermedio examine la cabecera IP completa de 20 bytes y busque el prefijo más largo en una tabla de rutas gigantesca. **MPLS (RFC 3031)** acelera y flexibiliza esto anteponiendo una pequeña **etiqueta de 32 bits (4 bytes)** delante del paquete IP.

### Estructura de la Etiqueta MPLS (Shim Header):
```text
 0                   1                   2                   3
 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
|                Label (20 bits)        | TC/Exp |S|  TTL (8 b) |
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
```
- **Label (20 bits)**: Valor numérico de la etiqueta (rango de 0 a 1,048,575). Determina el camino de reenvío (**LSP - Label Switched Path**).
- **TC / EXP (Traffic Class - 3 bits)**: Utilizado para Calidad de Servicio (QoS), equivalente a los bits CoS o IP Precedence.
- **S (Bottom of Stack - 1 bit)**: Indica si es la última etiqueta de la pila (`1`) o si hay etiquetas anidadas adicionales debajo (`0`).
- **TTL (Time to Live - 8 bits)**: Previene bucles infinitos de conmutación.

### Operaciones MPLS:
- **Push**: El router PE de entrada recibe un paquete IP estándar e inserta una o más etiquetas MPLS.
- **Swap**: Los routers P del núcleo reemplazan la etiqueta entrante por una nueva etiqueta saliente consultando la tabla **LFIB (Label Forwarding Information Base)**.
- **Pop**: El penúltimo router o el router PE de salida retira la etiqueta MPLS para entregar el paquete IP nativo al cliente (**PHP - Penultimate Hop Popping**).

---

## 3. Aislamiento de Clientes con VRF (Virtual Routing and Forwarding)

**VRF** es el equivalente en capa 3 a lo que las VLANs son en capa 2: permite que un único router físico mantenga **múltiples tablas de enrutamiento completamente independientes y aisladas**. 

Esto significa que el Cliente A y el Cliente B pueden utilizar exactamente el mismo direccionamiento IP privado (`192.168.1.0/24`) en sus sedes sin que se produzca ningún conflicto ni fuga de paquetes.

```cisco
! Configuración de VRF en un Router Cisco PE
Router(config)# ip vrf CLIENTE_BANCO
Router(config-vrf)# rd 65000:100          ! Route Distinguisher (identificador único de 64 bits)
Router(config-vrf)# route-target export 65000:100
Router(config-vrf)# route-target import 65000:100

Router(config)# interface GigabitEthernet0/0/1
Router(config-if)# description Enlace hacia Sede Banco
Router(config-if)# ip vrf forwarding CLIENTE_BANCO
Router(config-if)# ip address 10.1.1.1 255.255.255.252
```

---

## 4. Fundamentos de BGP (Border Gateway Protocol)

BGP (RFC 4271) es el protocolo de enrutamiento de vector de caminos (**Path Vector**) que hace funcionar la Internet global, interconectando decenas de miles de **Sistemas Autónomos (AS)**.

- **eBGP (External BGP)**: Se establece entre routers pertenecientes a diferentes Sistemas Autónomos (ej. entre tu empresa con AS 65001 y tu ISP con AS 3356). La Distancia Administrativa por defecto es **20**. Exige que los routers sean vecinos directos en capa 3 (TTL=1).
- **iBGP (Internal BGP)**: Se establece entre routers dentro del mismo Sistema Autónomo (ej. entre routers PE del mismo ISP). Su Distancia Administrativa es **200**. Requiere una malla completa (*Full Mesh*) o el uso de **Route Reflectors (RR)** para prevenir bucles de enrutamiento.

### Los Atributos de Camino de BGP (Path Attributes)
A diferencia de OSPF (que solo mira el ancho de banda), BGP toma decisiones evaluando una rica lista de atributos configurables por políticas de negocio:
1. **Weight**: Propietario de Cisco, de ámbito estrictamente local en el router (mayor es mejor).
2. **Local Preference**: Comunica a todo el AS qué enlace de salida preferir hacia el exterior (mayor es mejor; valor por defecto 100).
3. **Originate**: Prefiere rutas originadas localmente en el propio router.
4. **AS-Path**: Prefiere el camino que atraviese el **menor número de Sistemas Autónomos**.
5. **Origin Code**: IGP (`i`) es preferido sobre Exterior (`e`) e Incompleto (`?`).
6. **MED (Multi-Exit Discriminator)**: Sugiere al AS vecino cuál de sus enlaces de entrada preferir (menor es mejor).
7. **eBGP sobre iBGP**: Prefiere rutas aprendidas por eBGP sobre las aprendidas internamente.

---

## 5. El Futuro: Segment Routing (SR)

Tradicionalmente, MPLS requería que operaran simultáneamente tres protocolos diferentes: un IGP (OSPF/IS-IS) para conectividad IP, **LDP (Label Distribution Protocol)** para distribuir etiquetas y **RSVP-TE** para ingeniería de tráfico.

**Segment Routing (SR)** moderniza y simplifica las redes de proveedor eliminando LDP y RSVP:
- El propio protocolo IGP (OSPF o IS-IS) distribuye directamente las etiquetas (denominadas **Segment IDs - SIDs**).
- Opera bajo el paradigma de enrutamiento por origen (*Source Routing*): el router de entrada codifica toda la lista de saltos requeridos directamente en la cabecera del paquete, permitiendo que el núcleo permanezca completamente libre de estado (*Stateless Core*).
