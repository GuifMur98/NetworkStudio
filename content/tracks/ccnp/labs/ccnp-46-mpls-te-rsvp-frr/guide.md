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
