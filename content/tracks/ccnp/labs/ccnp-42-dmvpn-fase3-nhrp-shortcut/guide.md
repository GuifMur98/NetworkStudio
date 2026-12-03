# DMVPN Fase 3 con Sumarización NHRP Redirect y Shortcut

## Objetivos
- Implementa DMVPN Fase 3 sobre túnel mGRE con EIGRP sumarizado en el Hub, 'ip nhrp redirect' en Hub e 'ip nhrp shortcut' en ambos Spokes.
- Configurar, verificar y validar por CLI los resultados exigidos (Avanzado · ~50 min).
- Recursos recomendados en GNS3: **4 GB RAM (4x vios-l3)**.

## Topología
**ISP** (`vios-l3`), **HUB** (`vios-l3`), **SPOKE1** (`vios-l3`), **SPOKE2** (`vios-l3`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| HUB | `Gi0/0 / Tunnel0` | `198.51.100.1 / 172.16.0.1/24` | — |
| SPOKE1 | `Gi0/0 / Tunnel0` | `198.51.100.11 / 172.16.0.11/24` | — |
| SPOKE2 | `Gi0/0 / Tunnel0` | `198.51.100.12 / 172.16.0.12/24` | — |

## Tareas
1. Configurar transporte IP en ISP (198.51.100.x), HUB, SPOKE1 y SPOKE2.
2. Crear Tunnel0 mGRE NHRP network-id 30 habilitando 'ip nhrp redirect' en HUB e 'ip nhrp shortcut' + 'ip nhrp redirect' en Spokes.
3. Levantar EIGRP 100 sobre 172.16.0.0/24 con sumarización hacia 10.0.0.0/8 y validar DMVPN.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **HUB**: `show dmvpn` *(40 pts)*
- **SPOKE1**: `show running-config interface Tunnel0` *(35 pts)*
- **HUB**: `show ip eigrp neighbors` *(25 pts)*
