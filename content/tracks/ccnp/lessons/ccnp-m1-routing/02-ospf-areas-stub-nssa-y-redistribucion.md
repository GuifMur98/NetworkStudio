---
title: "OSPF a Escala (LSAs, Stub/NSSA) y Redistribución Mutua Libre de Bucles"
order: 2
duration: 55
objectives:
  - "Identificar tipos de LSA OSPFv2 (1, 2, 3, 4, 5 y 7) y sus ámbitos de propagación."
  - "Reducir tablas LSDB en sucursales usando áreas Stub, Totally Stubby, NSSA y Totally NSSA."
  - "Diseñar redistribución mutua de dos puntos entre OSPF y EIGRP evitando bucles de dominio con Route-Maps + Route Tags."
examTopics: ["ENCOR-3.1", "SPCOR-2.2"]
lab: "ccnp-35-redistribucion-mutua-tags"
quiz:
  - q: "¿Qué tipo de área OSPF bloquea LSAs Type 3, 4 y 5 inyectando únicamente una ruta por defecto desde el ABR, pero permite un ASBR interno generando Type 7?"
    options:
      - "Totally NSSA (no-summary en área NSSA)"
      - "Stub estándar"
      - "Área 0 Backbone"
      - "Totally Stubby estándar"
    answer: 0
    explain: "Totally NSSA ('area X nssa no-summary' en el ABR) bloquea LSAs inter-área (Type 3/4) y externos (Type 5) permitiendo redistribución local vía LSA Type 7."
  - q: "¿Qué LSA genera un ABR en áreas estándar para anunciar redes pertenecientes a otra área OSPF?"
    options:
      - "LSA Type 3 (Summary Network LSA)"
      - "LSA Type 1 (Router LSA)"
      - "LSA Type 2 (Network LSA)"
      - "LSA Type 5 (AS External LSA)"
    answer: 0
    explain: "Type 1 y 2 permanecen dentro de su área; los ABRs resumen prefijos inter-área mediante LSA Type 3."
  - q: "¿Por qué la redistribución mutua en dos puntos entre EIGRP (AD 90/170) y OSPF (AD 110) puede crear suboptimización o bucles sin Route Tags?"
    options:
      - "Porque una ruta externa EIGRP tiene AD 170 (> AD 110 de OSPF), haciendo que el segundo router prefiera el camino OSPF de vuelta (domain loop)"
      - "Porque EIGRP no soporta máscaras /24"
      - "Porque OSPF usa TCP 179"
      - "Porque los tags cambian la MAC del puerto"
    answer: 0
    explain: "EIGRP External AD=170 es peor que OSPF AD=110; sin denegar rutas etiquetadas al re-redistribuir, el tráfico puede rebotar entre dominios."
  - q: "¿Qué parámetro requiere el comando 'redistribute ospf 1' dentro de EIGRP para que las rutas no queden con métrica infinita?"
    options:
      - "Definir la métrica semilla (metric BW Delay Reliability Load MTU o default-metric)"
      - "Añadir subnets únicamente"
      - "Activar split-horizon disabled"
      - "Asignar router-id 0.0.0.0"
    answer: 0
    explain: "Sin metric semilla explícita o default-metric, EIGRP asigna métrica infinita y descarta las rutas redistribuidas (salvo rutas conectadas/estáticas)."
---
## Para qué sirve este tema

Cuando una red OSPF crece por encima de decenas de routers o integra sucursales tras una fusión empresarial, mantener toda la topología en Área 0 dispara el tamaño de la LSDB y provoca recálculos SPF frecuentes. Diseñar **áreas especiales OSPF** (Stub, Totally Stubby, NSSA y Totally NSSA) comprime las tablas de enrutamiento en las sucursales. Paralelamente, en entornos mixtos que conectan OSPF y EIGRP en dos puntos de frontera, la **redistribución mutua con Route Tags** evita bucles provocados por diferencias de Distancia Administrativa (AD).

## Anatomía de LSAs OSPFv2 y áreas especiales

OSPFv2 sincroniza su topología mediante paquetes **LSA (Link-State Advertisement)**. La compresión en sucursales se logra filtrando tipos específicos de LSA en los **ABR (Area Border Routers)** y sustituyéndolos por una ruta por defecto `0.0.0.0/0`:

- **LSA Type 1 (Router) y Type 2 (Network):** describen enlaces y segmentos multiacceso (DR) dentro de cada área; nunca cruzan un ABR.
- **LSA Type 3 (Summary):** generado por el ABR para anunciar redes de un área hacia otra área.
- **LSA Type 4 (ASBR Summary):** indica cómo alcanzar al ASBR ubicado en otra área.
- **LSA Type 5 (AS External):** inyectado por un ASBR al redistribuir rutas externas (EIGRP, BGP, estáticas) hacia todo el dominio salvo áreas Stub/NSSA.
- **LSA Type 7 (NSSA External):** generado por un ASBR dentro de un área NSSA; el ABR lo traduce a LSA Type 5 al pasarlo al Área 0.

| Tipo de área OSPF | LSA 1 y 2 | LSA 3 (Inter-Area) | LSA 4 y 5 (Externos) | LSA 7 (NSSA Ext) | Default `0.0.0.0/0` en ABR |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Estándar (Normal)** | Sí | Sí | Sí | No | Manual (`default-information originate`) |
| **Stub** | Sí | Sí | **Bloqueado** | No | **Automática (LSA Type 3)** |
| **Totally Stubby** | Sí | **Bloqueado** | **Bloqueado** | No | **Automática (LSA Type 3)** |
| **NSSA** | Sí | Sí | **Bloqueado** | **Sí** | Opcional (`default-information-originate`) |
| **Totally NSSA** | Sí | **Bloqueado** | **Bloqueado** | **Sí** | **Automática (LSA Type 3)** |

Todos los routers del área deben coincidir en las banderas `stub` o `nssa` para formar adyacencia, pero el modificador `no-summary` se configura únicamente en el ABR.

## Redistribución mutua de dos puntos sin bucles

Cuando dos routers frontera (**ASBR1** y **ASBR2**) redistribuyen bidireccionalmente entre **EIGRP** (AD interna `90`, externa `170`) y **OSPF** (AD `110`), surge el riesgo de **Domain Loop**. Si una ruta EIGRP externa (AD `170`) entra en OSPF por ASBR1 (AD `110`), ASBR2 preferirá el camino OSPF (`110 < 170`) en lugar de la ruta EIGRP original, creando re-redistribución circular y rutas subóptimas.

Para evitarlo se combinan **Route Tags** (etiquetar rutas al salir de su dominio con `set tag` y bloquear con `match tag` su reingreso inverso en ambos ASBR) y, cuando proceda, ajustar `distance ospf external` por encima de `170`.

## Configuración de Totally NSSA y redistribución etiquetada

```text
! En el ABR del Area 10 (Totally NSSA):
router ospf 1
 area 10 nssa no-summary
!
! En router interno del Area 10:
router ospf 1
 area 10 nssa
!
! En ASBR1 y ASBR2 (Redistribucion mutua segura con Tags):
route-map RM_EIGRP_TO_OSPF deny 10
 match tag 110
route-map RM_EIGRP_TO_OSPF permit 20
 set tag 90
!
route-map RM_OSPF_TO_EIGRP deny 10
 match tag 90
route-map RM_OSPF_TO_EIGRP permit 20
 set tag 110
!
router ospf 1
 redistribute eigrp 100 subnets metric-type 1 route-map RM_EIGRP_TO_OSPF
!
router eigrp 100
 redistribute ospf 1 metric 10000 100 255 1 1500 route-map RM_OSPF_TO_EIGRP
```

Para auditar las rutas NSSA Type 7 y confirmar que los tags previenen la reinyección:

```text
ASBR1# show ip ospf database nssa-external
ASBR1# show ip route ospf | include tag
O E1     172.16.20.0/24 [110/21] via 10.1.12.2, 00:04:12, GigabitEthernet0/0, tag 90
```

## Métricas Externas (`O E1` vs `O E2`), Traducción NSSA y Control de AD

Al redistribuir prefijos externos hacia OSPF, la elección entre **`metric-type 1` (`O E1`)** y **`metric-type 2` (`O E2`, por defecto)** altera la selección óptima cuando existen dos ASBRs de salida:
- **`O E2` (Defecto, métrica semilla `20`):** El costo anunciado permanece constante en toda la red sin sumar el costo interno OSPF hacia el ASBR; solo usa el costo IGP interno al ASBR en caso de empate en el costo externo.
- **`O E1` (`metric-type 1`):** Suma la métrica externa semilla más el costo IGP acumulado hasta el ASBR (y **cualquier ruta `O E1` siempre vence a una `O E2`** sin importar su valor numérico), ideal cuando existen múltiples puntos de salida hacia Internet o EIGRP.

### Traducción Type 7 → Type 5 con Múltiples ABRs en NSSA
Si un área NSSA posee dos ABRs (`ABR1` y `ABR2`), **solo el ABR con el Router-ID más alto** ejecuta la traducción de LSA Type 7 a Type 5 hacia el Área 0 (asumiendo alcance al forwarding address), evitando LSAs Type 5 duplicados en el backbone.

### Control de Distancia Administrativa ante Rutas Subóptimas
Cuando redistribuyes desde EIGRP (AD externa `170`) hacia OSPF (AD `110`), un segundo ASBR preferirá la ruta OSPF aprendida indirectamente (`110 < 170`) en lugar de la ruta nativa EIGRP externa. Además de bloquear la reinyección con **Route Tags**, puedes igualar la prioridad en OSPF bajando o elevando específicamente las rutas externas en `router ospf`:

```text
router ospf 1
 distance ospf external 175 intra-area 110 inter-area 110
```

## Errores comunes

- Olvidar `subnets` al redistribuir en OSPF (`redistribute eigrp 100 subnets`), descartando redes VLSM y anunciando solo límites classful `/8`, `/16` o `/24`.
- Omitir la métrica semilla de cinco componentes (`metric BW Delay Reliability Load MTU` o `default-metric`) al redistribuir hacia EIGRP: sin ella, EIGRP asigna métrica infinita e ignora las rutas.
- Poner `no-summary` en routers internos en lugar de aplicarlo solo en el ABR.
- Asumir que un área NSSA sin `no-summary` inyecta `0.0.0.0/0` por defecto: requiere `area X nssa default-information-originate` explícito en el ABR.

## Checklist antes de avanzar

- [ ] Identificar origen y propagación de los LSAs Type 1, 2, 3, 4, 5 y 7 en `show ip ospf database`.
- [ ] Elegir entre Stub, Totally Stubby, NSSA y Totally NSSA según exista o no un ASBR local.
- [ ] Incluir `subnets` en OSPF y métrica semilla en EIGRP durante una redistribución.
- [ ] Verificar los Route Tags asignados en la RIB mediante `show ip route`.
