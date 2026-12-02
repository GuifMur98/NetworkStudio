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

En redes de borde empresariales y proveedores de servicio, **BGP-4** controla exactamente por qué ISP sale e ingresa cada prefijo corporativo y cómo escalan cientos de routers internos sin malla completa $N(N-1)/2$.

## 1. Orden Crítico de Selección BGP (Cisco IOS)

| Prioridad | Atributo | Alcance | Propósito Principal |
| :---: | :--- | :--- | :--- |
| **1** | **Weight** | Local al router (Cisco) | Preferir salida desde este router |
| **2** | **Local Preference** | Todo el AS propio (iBGP) | Preferir punto de salida global del AS |
| **3** | **Locally Originated** | Local | Preferir prefijo inyectado por `network`/`redistribute` |
| **4** | **AS-Path** | Global (eBGP) | Menor cantidad de saltos AS (o manipulado con `prepend`) |
| **5** | **Origin** | Global | `IGP (i) < EGP (e) < Incomplete (?)` |
| **6** | **MED** | Entre 2 AS adyacentes | Sugerir al AS vecino por qué enlace entrar |

```cisco
route-map RM_ISP1_OUT permit 10
 set as-path prepend 65100 65100
!
router bgp 65100
 neighbor 203.0.113.1 route-map RM_ISP1_OUT out
```

## 2. Route Reflectors & Communities

Un **Route Reflector (RR)** refleja rutas aprendidas de un cliente hacia clientes y no-clientes, y rutas de no-clientes hacia clientes (`neighbor X.X.X.X route-reflector-client`). Recuerda siempre habilitar `send-community both` en cada vecino para que los valores de Community sobrevivan los saltos.

## Errores comunes

- Modificar **Local Preference** esperando influir en tráfico *entrante* desde Internet (Local Preference solo controla tráfico *saliente*).
- Olvidar `neighbor X.X.X.X send-community` en Cisco IOS, eliminando Communities silenciosamente al anunciar.
- Olvidar `next-hop-self` en bordes iBGP.

## Checklist antes de avanzar

- [ ] Diferenciar control de tráfico saliente (Weight/Local-Pref) vs entrante (AS-Path Prepend/MED/Communities).
- [ ] Explicar `ORIGINATOR_ID` y `CLUSTER_LIST` en Route Reflectors.
- [ ] Validar rutas recibidas/anunciadas con `show ip bgp` y `show ip bgp neighbors ... routes`.
