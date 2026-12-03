# Despliegue WLC + Switch Trunk + Cliente Wireless

## Objetivos
- Integra el controlador Cisco vWLC con switch IOSv-L2 en modo trunk 802.1Q y cliente Ubuntu Wireless verificando VLANs de gestión y WLAN.
- Configurar, verificar y validar por CLI los resultados exigidos (Intermedio · ~50 min).
- Recursos recomendados en GNS3: **5 GB RAM (cisco-vwlc + vios-l2 + ubuntu-wireless)**.

## Topología
**WLC1** (`cisco-vwlc-8-7-102`), **SW1** (`vios-l2`), **R1** (`vios-l3`), **WIFI-PC** (`ubuntu-wireless-24-04-202604`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| R1 | `Gi0/0.99` | `10.99.0.1/24` | — |
| R1 | `Gi0/0.10` | `10.10.10.1/24` | — |
| WLC1 | `Management (VLAN 99)` | `10.99.0.10/24` | 10.99.0.1 |

## Tareas
1. Crear en SW1 las VLANs 10 (WLAN-CORP) y 99 (WLC-MGMT) y configurar Gi0/0 y Gi0/1 en trunk 802.1Q permitiendo 10,99.
2. Configurar en R1 Router-on-a-Stick con subinterfaces Gi0/0.10 (10.10.10.1/24) y Gi0/0.99 (10.99.0.1/24).
3. Verificar el trunk activo en SW1 y las subinterfaces operativas en R1.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **SW1**: `show interfaces trunk` *(35 pts)*
- **SW1**: `show vlan brief` *(30 pts)*
- **R1**: `show ip interface brief` *(35 pts)*
