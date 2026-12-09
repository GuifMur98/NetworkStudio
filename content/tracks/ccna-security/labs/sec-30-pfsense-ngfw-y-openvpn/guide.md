# pfSense NGFW: Segmentación WAN/LAN, Reglas Stateful y Hardening Perimetral

## Objetivos
- Despliega pfSense CE en GNS3 conectando una zona WAN contra R-ISP y una LAN corporativa detrás de FreeBSD Packet Filter (`pf`).
- Configurar, verificar y validar por CLI los resultados exigidos (intermedio · ~40 min).
- Recursos recomendados en GNS3: **3 – 4 GB RAM**.

## Topología
**PFSENSE1** (`pfsense-ce-2-6-0-release-amd`), **R-ISP** (`vios-l3`), **SW-LAN** (`vios-l2`), **CLIENT1** (`noble-linux`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| R-ISP | `Gi0/0` | `203.0.113.1/30` | — |
| PFSENSE1 | `vtnet0 (WAN)` | `203.0.113.2/30` | — |
| PFSENSE1 | `vtnet1 (LAN)` | `192.168.15.1/24` | — |
| CLIENT1 | `ens3` | `192.168.15.10/24` | 192.168.15.1 |

## Tareas
1. Configura Gi0/0 en R-ISP con 203.0.113.1/30.
2. En la consola de PFSENSE1, asigna `vtnet0` como WAN (`203.0.113.2/30`) y `vtnet1` como LAN (`192.168.15.1/24`).
3. Desde el shell (opción 8) de PFSENSE1 verifica las reglas cargadas con `pfctl -sr` y confirma ping hacia `203.0.113.1`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **R-ISP**: `show ip interface brief` *(50 pts)*
- **R-ISP**: `ping 203.0.113.2` *(50 pts)*

## Preguntas de repaso
1. **¿Por qué pfSense bloquea por defecto el tráfico entrante hacia la interfaz `vtnet0 (WAN)` incluyendo ICMP?**
   - Sigue el principio de denegación por defecto (*default deny*) en zonas no confiables y bloquea redes privadas/bogon; solo permite tráfico explícitamente autorizado o respuestas stateful de conexiones salientes.
2. **¿Qué función cumple el comando `pfctl -sr` en el shell de FreeBSD/pfSense?**
   - Muestra las reglas activas de filtrado del motor Packet Filter (`pf`) actualmente cargadas en el kernel.
3. **¿Cómo se relaciona la tabla de estados (`pfctl -ss`) con el comportamiento stateful del firewall?**
   - Registra cada flujo permitido (IP/puerto origen-destino y estado TCP/UDP), permitiendo el retorno automático sin crear reglas inversas manuales.
