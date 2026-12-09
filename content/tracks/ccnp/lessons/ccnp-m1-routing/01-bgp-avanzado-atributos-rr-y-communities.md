---
title: "BGP Avanzado: Best-Path Selection, Route Reflectors y BGP Communities"
order: 1
duration: 55
objectives:
  - "Manipular atributos BGP (Weight, Local Preference, AS-Path Prepend, MED) con Route-Maps en escenarios Dual-ISP."
  - "Escalar iBGP sin malla completa mediante Route Reflectors (Cluster-ID, Originator-ID) sin crear bucles."
  - "Etiquetar prefijos con BGP Standard/Extended Communities para señalización entre AS."
examTopics: ["ENCOR-3.2", "SPCOR-2.1"]
lab: "ccnp-36-bgp-routemap-prepend-med"
quiz:
  - q: "En el algoritmo BGP Best-Path Selection de Cisco IOS, ¿qué atributo se evalúa inmediatamente después de Weight?"
    options:
      - "Local Preference"
      - "MED (Multi-Exit Discriminator)"
      - "AS-Path más corto"
      - "Router-ID más bajo"
    answer: 0
    explain: "El orden clásico: Weight (local Cisco) -> Local Preference (todo el AS) -> Localmente originado -> AS-Path más corto -> Origin -> MED."
  - q: "¿Por qué iBGP requiere habitualmente full-mesh o Route Reflectors?"
    options:
      - "Por la regla Split-Horizon de iBGP que prohíbe re-anunciar rutas aprendidas de un vecino iBGP hacia otro vecino iBGP"
      - "Porque iBGP utiliza multicast 224.0.0.10"
      - "Porque iBGP solo soporta máscaras /30"
      - "Porque Weight expira cada 30 segundos"
    answer: 0
    explain: "iBGP no modifica AS-Path dentro del mismo AS, por eso evita bucles prohibiendo re-propagar prefijos iBGP salvo desde un Route Reflector."
  - q: "¿Qué par de atributos garantizan la prevención de bucles cuando hay múltiples Route Reflectors en un mismo cluster?"
    options:
      - "ORIGINATOR_ID y CLUSTER_LIST"
      - "Weight y MED"
      - "Next-Hop-Self y Metric"
      - "Tag y Distance"
    answer: 0
    explain: "Si un RR ve su CLUSTER_ID en CLUSTER_LIST o un router ve su Router-ID en ORIGINATOR_ID, descarta la actualización."
  - q: "¿Qué community BGP estándar indica a un vecino eBGP que NO re-anuncie esa ruta fuera de su AS?"
    options:
      - "no-export"
      - "local-as"
      - "internet"
      - "additive"
    answer: 0
    explain: "'no-export' permite propagar dentro del AS (y confederaciones) pero impide exportar a pares eBGP externos."
---
## Para qué sirve este tema

En redes empresariales multihomed y backbones de proveedores de servicio, **BGP-4** gobierna el enrutamiento entre Sistemas Autónomos (AS). A diferencia de OSPF o EIGRP, BGP aplica políticas de negocio mediante **Path Attributes (PAs)**. Dominar la tabla de decisión **Best-Path Selection**, escalar iBGP con **Route Reflectors (RR)** y señalizar políticas mediante **BGP Communities** permite decidir por qué ISP sale el tráfico, influir en el tráfico entrante y evitar mallas completas iBGP de $N(N-1)/2$ sesiones.

## Algoritmo BGP Best-Path Selection y manipulación de flujo

Antes de evaluar atributos, BGP exige que el **Next-Hop** sea alcanzable en la RIB/CEF y que el `AS_PATH` no contenga nuestro propio AS (prevención de bucles eBGP). Luego Cisco IOS-XE evalúa secuencialmente los atributos hasta seleccionar un único *Best Path*:

| Orden | Atributo BGP | Alcance | Regla de desempate | Uso en ingeniería de tráfico |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **Weight** | Local al router (Cisco) | Mayor gana (defecto `0`, `32768` local) | Preferir salida por un ISP solo en este router |
| **2** | **Local Preference** | Todo el AS (iBGP) | Mayor gana (defecto `100`) | Elegir el punto de salida global del AS |
| **3** | **Locally Originated** | Local al router | `network`/`aggregate` antes que `redistribute` | Priorizar prefijos propios sobre aprendidos |
| **4** | **AS-Path** | Global (eBGP) | Menor número de saltos AS | Influir en tráfico entrante con `as-path prepend` |
| **5** | **Origin** | Global | `IGP (i) < EGP (e) < Incomplete (?)` | Desempate secundario por origen de inyección |
| **6** | **MED** | Entre 2 AS vecinos | Menor métrica gana (defecto `0`) | Sugerir al ISP vecino por qué enlace entrar |
| **7** | **eBGP sobre iBGP** | Adyacencia | eBGP preferido frente a iBGP | Evitar tránsito interno innecesario |
| **8** | **Métrica IGP al Next-Hop** | Local al router | Menor costo IGP hacia `NEXT_HOP` | Hot-Potato Routing hacia el borde más cercano |

Para controlar tráfico **saliente**, se modifica **Weight** o **Local Preference** en sentido **inbound** (`route-map ... in`). Para influir en tráfico **entrante**, se anuncian prefijos en sentido **outbound** (`route-map ... out`) aplicando **AS-Path Prepending** en el enlace secundario o **MED** hacia un mismo ISP.

## Escalabilidad iBGP con Route Reflectors y Communities

La regla **Split-Horizon de iBGP** prohíbe re-anunciar a un vecino iBGP rutas aprendidas de otro vecino iBGP porque dentro del AS el `AS_PATH` no cambia. Para evitar mallas completas, un **Route Reflector (RR)** recibe el comando `neighbor <ip> route-reflector-client` y aplica tres reglas:
1. Ruta de un **cliente**: se refleja a clientes, no-clientes y pares eBGP.
2. Ruta de un **no-cliente**: se refleja solo a clientes y pares eBGP.
3. Ruta de un **par eBGP**: se anuncia a todos los clientes y no-clientes iBGP.

En clusters con múltiples RR redundantes, los bucles se evitan mediante dos atributos opcionales no transitivos: **ORIGINATOR_ID** (Router-ID del primer emisor iBGP) y **CLUSTER_LIST** (lista de `Cluster-ID` atravesados). Si un router ve su Router-ID en `ORIGINATOR_ID` o un RR detecta su `CLUSTER_ID` en `CLUSTER_LIST`, descarta la actualización.

Las **BGP Communities** (estándar 32 bits `AS:Valor` y Large Communities RFC 8092) etiquetan prefijos para que el ISP ejecute acciones automatizadas (ajustar Local Preference o activar *blackhole* DDoS). Las comunidades bien conocidas son `no-export` (no anunciar a pares eBGP), `no-advertise` (no anunciar a ningún vecino) y `local-as` (no salir del sub-AS).

## Implementación y verificación en Cisco IOS-XE

El siguiente ejemplo configura `BR1` como cliente del Route Reflector `10.255.0.10`, asignando Local Preference `200` al ISP primario, `as-path prepend` hacia el ISP secundario y envío de Communities:

```text
ip bgp-community new-format
!
ip prefix-list PL_CORP_NET seq 10 permit 198.51.100.0/24
!
route-map RM_ISP_PRIM_IN permit 10
 set local-preference 200
!
route-map RM_ISP_SEC_OUT permit 10
 match ip address prefix-list PL_CORP_NET
 set as-path prepend 65100 65100
 set community 65200:80 additive
!
router bgp 65100
 bgp router-id 10.255.0.1
 neighbor 10.255.0.10 remote-as 65100
 neighbor 10.255.0.10 update-source Loopback0
 neighbor 10.255.0.10 next-hop-self
 neighbor 10.255.0.10 send-community both
 neighbor 203.0.113.1 remote-as 65200
 neighbor 203.0.113.1 route-map RM_ISP_PRIM_IN in
 neighbor 198.18.0.1 remote-as 65300
 neighbor 198.18.0.1 send-community both
 neighbor 198.18.0.1 route-map RM_ISP_SEC_OUT out
```

Tras modificar políticas, ejecuta un refresco suave sin tirar la sesión y audita los atributos recibidos:

```text
BR1# clear ip bgp 203.0.113.1 soft in
BR1# show ip bgp 198.51.100.0/24
BGP routing table entry for 198.51.100.0/24, version 14
Paths: (2 available, best #1, table default)
  10.255.0.2 from 10.255.0.10 (10.255.0.2)
    Origin IGP, metric 0, localpref 200, valid, internal, best
    Originator: 10.255.0.2, Cluster list: 10.255.0.10
```

## Errores comunes

- Modificar **Local Preference** esperando influir en tráfico entrante desde Internet: Local Preference solo gobierna tráfico saliente dentro de tu AS.
- Olvidar `neighbor <ip> send-community both` en cada salto iBGP/eBGP: IOS elimina las Communities por defecto.
- Omitir `next-hop-self` en bordes hacia vecinos iBGP: el Next-Hop externo resulta inaccesible y el prefijo nunca entra en la RIB.
- Crear un `route-map` con `permit 10` filtrado sin cláusula `permit 20` abierta cuando deseas permitir el resto de rutas sin cambios.

## Checklist antes de avanzar

- [ ] Enumerar el orden de selección BGP desde Weight hasta métrica IGP y Router-ID.
- [ ] Diferenciar control saliente (Weight / Local-Pref) frente a entrante (Prepend / MED / Communities).
- [ ] Explicar cómo `ORIGINATOR_ID` y `CLUSTER_LIST` previenen bucles entre Route Reflectors.
- [ ] Validar rutas recibidas y anunciadas con `show ip bgp neighbors <ip> received-routes` y `advertised-routes`.
