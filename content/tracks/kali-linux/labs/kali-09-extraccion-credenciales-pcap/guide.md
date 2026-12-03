# Análisis Forense PCAP: Captura y Extracción de Credenciales en Claro con Tshark

## Objetivos
- Captura tráfico HTTP/Telnet entre un cliente y router dentro del laboratorio y extrae sesiones y credenciales expuestas usando `tshark`.
- Configurar, verificar y validar por CLI los resultados exigidos (intermedio · ~35 min).
- Recursos recomendados en GNS3: **1 – 2 GB RAM**.

## Topología
**KALI-AUD** (`ubuntu-wireless-24-04-202604`), **SW-TAP** (`vios-l2`), **R-LEGACY** (`vios-l3`), **PC-USER** (`vpcs`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| R-LEGACY | `Gi0/0` | `10.88.4.1/24` | — |
| KALI-AUD | `ens3` | `10.88.4.50/24` | — |
| PC-USER | `eth0` | `10.88.4.10/24` | — |

## Tareas
1. Configura R-LEGACY con Telnet temporalmente abierto y SSH listo para migración.
2. Inicia captura de paquetes desde KALI-AUD (`tshark -i ens3 -w /tmp/audit.pcap`) mientras generas sesión Telnet/HTTP.
3. Reconstruye el stream con `tshark -r /tmp/audit.pcap -q -z follow,tcp,ascii,0` y cierra Telnet en R-LEGACY (`transport input ssh`).

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **R-LEGACY**: `show running-config | section line vty` *(50 pts)*
- **KALI-AUD**: `which tshark` *(50 pts)*
