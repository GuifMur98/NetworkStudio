# Multicast Empresarial: PIM Sparse Mode y Static RP

## Objetivos
- Configura enrutamiento multicast IP en 3 routers Cisco IOSv con OSPF unicast, PIM Sparse Mode en interfaces, Static RP en Loopback0 y validación igmp join-group.
- Configurar, verificar y validar por CLI los resultados exigidos (Avanzado · ~45 min).
- Recursos recomendados en GNS3: **3 GB RAM (3x vios-l3)**.

## Topología
**R1-SRC** (`vios-l3`), **R2-RP** (`vios-l3`), **R3-RCV** (`vios-l3`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| R2-RP | `Loopback0` | `10.255.0.2/32` | — |
| R1-SRC | `Gi0/0` | `10.12.0.1/30` | — |
| R2-RP | `Gi0/0` | `10.12.0.2/30` | — |
| R2-RP | `Gi0/1` | `10.23.0.1/30` | — |
| R3-RCV | `Gi0/0` | `10.23.0.2/30` | — |

## Tareas
1. Configurar conectividad OSPF Área 0 completa entre R1-SRC, R2-RP (Lo0 10.255.0.2/32) y R3-RCV.
2. Habilitar 'ip multicast-routing', 'ip pim sparse-mode' en interfaces físicas/Loopback y 'ip pim rp-address 10.255.0.2' en los 3 routers.
3. Unir R3-RCV Gi0/0 al grupo 239.1.1.10 con 'ip igmp join-group 239.1.1.10' y validar tabla PIM/mroute.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **R2-RP**: `show ip pim neighbor` *(40 pts)*
- **R2-RP**: `show ip mroute` *(40 pts)*
- **R3-RCV**: `show ip igmp groups` *(20 pts)*
