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

## Preguntas de repaso

1. **¿Por qué el comando `tshark -r /tmp/audit.pcap -q -z follow,tcp,ascii,0` permite leer las credenciales de una sesión Telnet?**
   *Telnet no cifra los datos de aplicación; el módulo `follow,tcp,ascii,0` reconstruye en orden el flujo TCP completo de la conversación 0, mostrando los caracteres tecleados de usuario, contraseña y comandos.*
2. **¿Qué diferencia hay entre `transport input all` y `transport input ssh` en las líneas VTY de Cisco IOS?**
   *`transport input all` permite conexiones por protocolos inseguros como Telnet además de SSH, mientras que `transport input ssh` restringe el acceso administrativo remoto exclusivamente a sesiones cifradas SSH.*
3. **¿Por qué en una auditoría forense es recomendable capturar primero con `-w /tmp/audit.pcap` y analizar después con `-r`?**
   *Escribir los paquetes directamente a disco reduce la pérdida de tramas durante ráfagas de tráfico y permite aplicar múltiples filtros de visualización y reconstrucción de flujos sin repetir el incidente.*
