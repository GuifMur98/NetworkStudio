# Segment Routing Fast Reroute (TI-LFA) y SRGB

## Objetivos

- Configurar un núcleo IS-IS Nivel 2 con Segment Routing MPLS (`SR-MPLS`) y un bloque `SRGB` consistente entre `PE1`, `P1`, `P2` y `PE2`.
- Ajustar métricas IS-IS asimétricas entre el camino principal (`PE1`–`P1`–`PE2`) y el camino de respaldo (`PE1`–`P2`–`PE2`) para forzar el cálculo de una ruta de reparación precalculada.
- Habilitar *Per-Prefix Loop-Free Alternate* y *Topology-Independent LFA* (`TI-LFA`) en `PE1` y `PE2` para conmutación sub-50 ms ante fallo de enlace o nodo.
- Validar la instalación del `Repair Path` en la RIB/FIB mediante comandos `show` del evaluador.

## Topología

La topología en diamante con cuatro routers Cisco IOSv (`vios-l3`) proporciona rutas disjuntas entre `PE1` y `PE2` a través de `P1` y `P2`:

- **Equipos:** `PE1` (`vios-l3`), `P1` (`vios-l3`), `P2` (`vios-l3`) y `PE2` (`vios-l3`).
- **Enlaces:**
  - `PE1` (`Gi0/0`, puerto `0`) ↔ `P1` (`Gi0/0`, puerto `0`) — *Ruta principal (métrica 10)*
  - `PE1` (`Gi0/1`, puerto `1`) ↔ `P2` (`Gi0/0`, puerto `0`) — *Ruta de respaldo TI-LFA (métrica 20)*
  - `P1` (`Gi0/1`, puerto `1`) ↔ `PE2` (`Gi0/0`, puerto `0`) — *Ruta principal (métrica 10)*
  - `P2` (`Gi0/1`, puerto `1`) ↔ `PE2` (`Gi0/1`, puerto `1`) — *Ruta de respaldo TI-LFA (métrica 20)*

## Direccionamiento

| Equipo | Interfaz | Dirección IP / Máscara | NET IS-IS / Prefix-SID |
| :--- | :--- | :--- | :--- |
| `PE1` | `Gi0/0` / `Lo0` | `10.29.1.1/30` / `10.29.0.1/32` | `49.0001.0000.0000.0001.00` / Index `1` |
| `PE1` | `Gi0/1` | `10.29.14.1/30` | Hacia `P2 Gi0/0` (`10.29.14.2/30`) |
| `P1` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.29.1.2/30` / `10.29.2.1/30` / `10.29.0.2/32` | `49.0001.0000.0000.0002.00` / Index `2` |
| `P2` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.29.14.2/30` / `10.29.3.1/30` / `10.29.0.3/32` | `49.0001.0000.0000.0003.00` / Index `3` |
| `PE2` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.29.2.2/30` / `10.29.3.2/30` / `10.29.0.4/32` | `49.0001.0000.0000.0004.00` / Index `4` |
| `PE2` | `Loopback1` (ref.) | `10.29.4.1/30` | Prefijo de referencia de borde en `PE2` |

## Tareas

1. **Configurar direccionamiento IP de núcleo y Loopbacks para Segment Routing Fast Reroute (TI-LFA) y SRGB.**
   - Asigna las direcciones IP en `PE1`, `P1`, `P2` y `PE2` y levanta `router isis CORE` (`level-2-only`, `metric-style wide`) con interfaces `point-to-point`.
   - Configura una métrica IS-IS superior en los enlaces hacia `P2` (por ejemplo `isis metric 20`) para que la ruta por `P1` sea la única primaria y `P2` actúe como alternativa libre de bucles.

2. **Implementar la configuración principal de TI-LFA, SRGB y Loop-Free Alternate.**
   - Habilita `segment-routing mpls` con el mismo `global-block 16000 23999` y asigna `Prefix-SID` en `connected-prefix-sid-map` para cada `Loopback0`.
   - Dentro de `router isis CORE`, activa el cálculo de rutas de respaldo por prefijo (`fast-reroute per-prefix`) y la protección independiente de topología (`fast-reroute ti-lfa`) en `level-2`.

3. **Validar las tablas de enrutamiento, sesiones y políticas con comandos `show` en el Evaluador.**
   - Inspecciona la tabla de enrutamiento IP y la tabla CEF de `PE1` para confirmar la presencia de la ruta de reparación precalculada hacia `10.29.0.4/32`.
   - Verifica la pila de etiquetas de reparación y ejecuta **Evaluar Laboratorio**.

## Verificación

Comprueba los siguientes resultados en consola antes de enviar el laboratorio:

- En `PE1`: `show ip route` (o `show ip route 10.29.0.4`) — la salida debe incluir el indicador `Repair Path` apuntando al enlace de respaldo por `P2`. *(100 pts)*
- En `PE1` (adicional): `show isis fast-reroute summary` y `show ip cef 10.29.0.4 detail` — confirman la cobertura TI-LFA del 100% y el *backup repair label stack* en la FIB.

## Preguntas de repaso

- **¿Qué problema de LFA clásico y Remote LFA resuelve `TI-LFA`?**
  LFA clásico y Remote LFA no siempre garantizan cobertura del 100% en cualquier topología simétrica o en anillo y pueden elegir un camino subóptimo tras la convergencia; `TI-LFA` usa los segmentos de Segment Routing (Prefix-SID y Adjacency-SID) para construir una lista de reparación que sigue exactamente la topología post-convergencia con cobertura del 100%.

- **¿Qué es el espacio P y el espacio Q en el cálculo de TI-LFA?**
  El *espacio P* abarca los nodos alcanzables desde el router protector (`PLR`) sin atravesar el enlace o nodo protegido; el *espacio Q* comprende los nodos desde los cuales se alcanza el destino sin cruzar tampoco el elemento protegido. La intersección o unión mediante un *Adjacency-SID* define la pila de reparación TI-LFA.

- **¿Por qué se ajustó una métrica mayor en el camino por `P2` en este laboratorio?**
  Si ambas ramas (`P1` y `P2`) tuvieran exactamente la misma métrica, IS-IS instalaría dos rutas de igual coste (ECMP) en lugar de una ruta primaria única acompañada de un `Repair Path` de respaldo en `show ip route`.
