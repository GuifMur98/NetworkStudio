# PBR Avanzado Condicionado por IP SLA y Boolean Object Tracking

## Objetivos
- Combina dos sondas IP SLA icmp-echo mediante tracking booleano OR dirigiendo tráfico vía route-map PBR verify-availability.
- Configurar, verificar y validar por CLI los resultados exigidos (Avanzado · ~40 min).
- Recursos recomendados en GNS3: **3 GB RAM (3x vios-l3)**.

## Topología
**EDGE-R1** (`vios-l3`), **ISP-A** (`vios-l3`), **ISP-B** (`vios-l3`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| EDGE-R1 | `Gi0/0 / Gi0/1` | `10.1.0.1/30 / 10.2.0.1/30` | — |
| ISP-A | `Gi0/0` | `10.1.0.2/30` | — |
| ISP-B | `Gi0/0` | `10.2.0.2/30` | — |

## Tareas
1. Configurar sondas IP SLA 10 y 20 midiendo 10.1.0.2 y 10.2.0.2 cada 5 segundos.
2. Crear track 10, track 20 y track 100 list boolean or.
3. Configurar route-map PBR-POLICY con 'set ip next-hop verify-availability 10.1.0.2 10 track 10'.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **EDGE-R1**: `show track brief` *(50 pts)*
- **EDGE-R1**: `show route-map PBR-POLICY` *(50 pts)*
