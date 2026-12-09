# MPLS Traffic Engineering con RSVP-TE y OSPF Opaque TED

## Objetivos
- Implementa túneles MPLS TE dinámicos sobre un backbone OSPF de 3 nodos con reserva RSVP-TE y cálculo CSPF.
- Configurar, verificar y validar por CLI los resultados exigidos (Experto · ~50 min).
- Recursos recomendados en GNS3: **3 GB RAM (3x vios-l3)**.

## Topología
**PE1** (`vios-l3`), **P1** (`vios-l3`), **PE2** (`vios-l3`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| PE1 | `Loopback0` | `10.0.0.1/32` | — |
| P1 | `Loopback0` | `10.0.0.2/32` | — |
| PE2 | `Loopback0` | `10.0.0.3/32` | — |

## Tareas
1. Habilitar 'mpls traffic-eng tunnels' e 'ip rsvp bandwidth 100000' en PE1, P1 y PE2.
2. Activar 'mpls traffic-eng area 0' en router ospf 1.
3. Crear Tunnel10 en PE1 destino 10.0.0.3 con bandwidth 20000 y verificar RSVP Up.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **PE1**: `show mpls traffic-eng tunnels brief` *(60 pts)*
- **P1**: `show ip rsvp reservation` *(40 pts)*

## Preguntas de repaso
1. **¿Para qué utiliza MPLS-TE las extensiones Opaque LSA (Tipo 10) de OSPF?**  
   Para inundar restricciones de ingeniería de tráfico (ancho de banda disponible, afinidad de enlaces, métrica TE) y construir la base de datos de ingeniería de tráfico (`TED`), necesaria para que CSPF calcule túneles restringidos.
2. **¿Qué función cumple RSVP-TE dentro de MPLS Traffic Engineering?**  
   Es el protocolo de señalización que recorre el camino calculado por CSPF (mediante mensajes `PATH` y `RESV`), reserva el ancho de banda solicitado en cada nodo y asigna las etiquetas MPLS del LSP.
3. **¿Cómo mejora MPLS-TE Fast Reroute (FRR) la resiliencia frente al recálculo tradicional de IGP?**  
   Precalcula un túnel de respaldo (NHOP/NNHOP bypass) alrededor de un enlace o nodo protegido; ante un fallo local, el Punto de Reparación Local (PLR) desvía el tráfico en menos de 50 ms antes de que el IGP reconverja.
