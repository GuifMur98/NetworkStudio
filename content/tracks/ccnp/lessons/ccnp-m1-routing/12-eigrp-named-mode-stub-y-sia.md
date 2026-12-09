---
title: "EIGRP Avanzado CCNP: Named Mode, Wide Metrics, SIA y EIGRP Stub"
order: 12
duration: 50
objectives:
  - "Migrar y configurar EIGRP Named Mode con Address Families IPv4/IPv6 unificadas y métricas extendidas de 64 bits (Wide Metrics)."
  - "Comprender el mecanismo de consultas DUAL (Query/Reply), prevenir condiciones Stuck-in-Active (SIA) y limitar dominios con EIGRP Stub."
  - "Dominar Feasible Successor (Feasibility Condition), sumarización manual y balanceo desigual (Variance) en topologías CCNP."
examTopics: ["ENCOR 3.2", "ENARSI 1.2"]
lab: "ccnp-06-eigrp-named-redist"
quiz:
  - q: "¿Qué condición matemática exacta (Feasibility Condition) debe cumplir una ruta de respaldo para convertirse en Feasible Successor (FS) sin riesgo de bucle?"
    options:
      - "Su Reported Distance (RD / Advertised Distance) debe ser estrictamente menor que la Feasible Distance (FD) actual del Successor"
      - "Su Feasible Distance debe ser exactamente igual a la del Successor"
      - "Su Reported Distance debe ser mayor o igual que la Feasible Distance"
      - "Debe tener el mismo Next-Hop físico que el Successor"
    answer: 0
    explain: "La Feasibility Condition exige RD < FD actual del Successor; esto garantiza topológicamente que la ruta alterna no pasa a través del propio router."
  - q: "¿Por qué introduce EIGRP Named Mode las Wide Metrics de 64 bits frente a las Classic Metrics de 32 bits?"
    options:
      - "Para diferenciar enlaces superiores a 10 Gbps (10G/40G/100G) donde la escala clásica de 32 bits satura la métrica mínima en 1"
      - "Para reemplazar BGP en Internet"
      - "Para cifrar las actualizaciones EIGRP con SHA-512 automáticamente"
      - "Para eliminar la necesidad de Autonomous System Number"
    answer: 0
    explain: "En Classic Mode (10^7 / BW_kbps), interfaces de 10G, 40G y 100G redondean todas al mismo mínimo; Wide Metrics (64-bit, escala 65536) resuelve interfaces hasta terabits."
  - q: "¿Cómo evita 'eigrp stub' que un router remoto sufra problemas de Stuck-in-Active (SIA) en redes Hub-and-Spoke?"
    options:
      - "Indica al Hub en los mensajes Hello que el Spoke no es tránsito; por lo tanto el Hub nunca le reenvía paquetes Query cuando cae una ruta"
      - "Desactiva por completo el algoritmo DUAL en el Hub"
      - "Convierte los paquetes Query en mensajes OSPF Hello"
      - "Reduce el Hold Timer a 1 segundo"
    answer: 0
    explain: "Al anunciar la bandera Stub en los Hellos, los vecinos excluyen al Spoke de las consultas DUAL Query, acotando el dominio de difusión de fallos."
  - q: "Si la métrica FD del Successor es 1000 y un Feasible Successor tiene FD 2400, ¿qué valor mínimo de 'variance' permite balanceo desigual (UCMP) por ambos?"
    options:
      - "variance 3 (ya que 1000 × 3 = 3000 > 2400)"
      - "variance 2 (1000 × 2 = 2000 < 2400)"
      - "variance 1 (solo ECMP exacto)"
      - "No es posible balancear rutas con distinta FD en EIGRP"
    answer: 0
    explain: "EIGRP instala rutas cuya FD < (FD_Successor × variance) siempre y cuando cumplan previamente la Feasibility Condition (ser FS)."
---

## Para qué sirve este tema

Aunque OSPF domina entornos multivendor y BGP gobierna la WAN, **EIGRP (RFC 7868)** sigue siendo ampliamente evaluado en **CCNP ENCOR y ENARSI** por su convergencia instantánea mediante rutas de respaldo precalculadas (**Feasible Successors**), su soporte nativo de **balanceo de carga de costo desigual (UCMP / Variance)** y su arquitectura modernizada en **EIGRP Named Mode**. Limitar correctamente los **DUAL Queries** mediante **Stub** y sumarización distingue un diseño resiliente de una caída en cascada por *Stuck-in-Active*.

## EIGRP Classic Mode vs Named Mode (64-Bit Wide Metrics)

En el modo clásico (`router eigrp 100`), IPv4, IPv6 y cada familia se configuraban por separado (`ipv6 router eigrp`), con parámetros dispersos entre el proceso y las interfaces (`ip summary-address eigrp ...`, `ip authentication mode eigrp ...`). **EIGRP Named Mode** (`router eigrp <NOMBRE>`) centraliza IPv4, IPv6, `af-interface` y `topology base` bajo una única jerarquía y activa **Wide Metrics de 64 bits** (`K1=1, K2=0, K3=1, K4=0, K5=0, K6=0`), resolviendo el problema donde enlaces de 10 Gbps, 40 Gbps y 100 Gbps obtenían idéntica métrica en la fórmula clásica.

| Dimensión | EIGRP Classic Mode | EIGRP Named Mode |
| :--- | :--- | :--- |
| **Comando raíz** | `router eigrp <AS>` (y separado para IPv6) | `router eigrp CORP_EIGRP` (`address-family ipv4` y `ipv6`) |
| **Métrica interna** | 32 bits (`Bandwidth` + `Delay`, escala `256`) | **64 bits Wide Metrics** (Throughput + Latency en picosegundos, escala `65536`) |
| **Configuración de interfaz** | Dispersa en `interface Gi0/0` | Centralizada en `af-interface GigabitEthernet0/0` y `af-interface default` |
| **Autenticación soportada** | MD5 únicamente | **MD5** y **HMAC-SHA-256** (`authentication mode hmac-sha-256`) |
| **Despliegue de políticas** | En `router` + interfaces | Dentro de `topology base` (`variance`, `maximum-paths`, `redistribute`) |

## Algoritmo DUAL: Successor, Feasible Successor y Stuck-in-Active (SIA)

**DUAL (*Diffusing Update Algorithm*)** mantiene cada prefijo en uno de dos estados: **`Passive` (saludable y estable)** o **`Active` (ruta perdida, buscando alternativa)**.

```text
[ Successor (Mejor ruta actual, FD = 1000) ] ---> Cae enlace físico
          |
          +--> ¿Existe algún Feasible Successor (RD < 1000) en tabla de topología?
                 |
                 +-- SÍ --> Failover INSTANTÁNEO (<50 ms) sin enviar ningún Query!
                 |
                 +-- NO --> Ruta pasa a estado ACTIVE -> Envía DUAL QUERY a todos los vecinos NO-Stub
                              |
                              +--> ¿Todos responden REPLY antes de 3 min (Active Timer)?
                                     |-- SÍ --> Instala nueva ruta Passive
                                     |-- NO (SIA-Query falla a los 90s) --> RESET de adyacencia (Stuck-in-Active)!
```

Para evitar tormentas de **DUAL Queries** y errores **SIA** en redes grandes, el ingeniero debe **limitar el ámbito de consulta** (*Query Scope*) mediante dos técnicas obligatorias:
1. **EIGRP Stub Routing (`eigrp stub connected summary`):** En sucursales conectadas a uno o dos routers Hub, el Spoke anuncia el bit *Stub* en sus paquetes Hello. Al caer una red en el core, el Hub **nunca envía Queries hacia los Spokes**, eliminando latencias WAN de la convergencia.
2. **Sumarización Manual en Fronteras (`summary-address`):** Si un router remoto pierde una `/24` específica pero su Hub solo recibió la ruta resumen `/16`, el Hub ni siquiera reenvía el Query si su tabla apunta a la sumarizada.

## Configuración Completa en EIGRP Named Mode (IOS-XE)

```cisco
configure terminal
router eigrp CORP_EIGRP
 !
 address-family ipv4 unicast autonomous-system 100
  ! --- Configuracion por defecto para todas las interfaces ---
  af-interface default
   passive-interface
  exit-af-interface
  !
  ! --- Enlace Core hacia Hub/Núcleo con HMAC-SHA-256 y BFD ---
  af-interface GigabitEthernet0/0
   no passive-interface
   bfd
   authentication mode hmac-sha-256 ClaveEigrp2026!
   summary-address 10.10.0.0 255.255.252.0
  exit-af-interface
  !
  topology base
   variance 2
   maximum-paths 4
   timers active-time 3
  exit-af-topology
  !
  network 10.0.0.0 0.255.255.255
  eigrp router-id 10.255.0.11
  ! En routers de sucursal (Spokes):
  eigrp stub connected summary
 exit-address-family
end
```

### Verificación de Topología, Feasible Successors y Rutas UCMP
```cisco
R1# show eigrp address-family ipv4 neighbors
R1# show eigrp address-family ipv4 topology
P 10.20.0.0/24, 1 successors, FD is 1638400
        via 10.0.12.2 (1638400/1310720), GigabitEthernet0/0
        via 10.0.13.2 (2949120/1310720), GigabitEthernet0/1   <-- RD 1310720 < FD 1638400 (Feasible Successor!)
R1# show ip route eigrp
```
En `show eigrp address-family ipv4 topology`, verifica el primer número de cada vía (**FD**) y el segundo (**RD**). Como `1310720 < 1638400`, el segundo camino califica como *Feasible Successor*; y al fijar `variance 2` (`1638400 × 2 = 3276800 > 2949120`), ambos caminos se instalan en la RIB balanceando tráfico proporcionalmente a sus métricas.

## Errores comunes

- **Activar `eigrp stub` en un router de tránsito (Core/Hub):** Un router Stub **no reenvía** rutas aprendidas de un vecino hacia otro; poner `eigrp stub` en un router central aísla las sucursales entre sí.
- **Usar `eigrp stub receive-only` cuando la sucursal tiene LANs conectadas:** `receive-only` prohíbe anunciar cualquier ruta (ni siquiera `connected` o `summary`).
- **Esperar que `variance` balancee una ruta que NO es Feasible Successor:** Ninguna ruta que viole la *Feasibility Condition* (`RD >= FD_Successor`) puede entrar jamás en balanceo UCMP, sin importar cuán alto sea `variance`.
- **Mezclar interfaces en Classic Mode con Wide Metrics sin revisar valores K:** Aunque compatibles por TLV clásico dentro del mismo AS, los enlaces >10G solo se distinguen correctamente cuando ambos pares operan Named Mode / Wide Metrics.

## Checklist antes de avanzar

- [ ] Estructuro procesos EIGRP Named Mode con `af-interface default`, `af-interface <if>` y `topology base`.
- [ ] Calculo **Feasible Successors** validando `RD < FD` y aplico **`variance`** para balanceo desigual UCMP.
- [ ] Limito consultas DUAL y prevengo **Stuck-in-Active (SIA)** combinando **`eigrp stub`** y **`summary-address`**.
- [ ] Audito vecinos, topología y rutas mediante `show eigrp address-family ipv4 topology` y `neighbors`.
