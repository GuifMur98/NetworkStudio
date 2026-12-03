# FortiAnalyzer: Integración OFTP, Reliable Logging y Verificación SIEM

## Objetivos
- Conecta un FortiGate con FortiAnalyzer usando OFTP cifrado TCP/514, activa políticas con `logtraffic all` y valida el envío en tiempo real.
- Configurar, verificar y validar por CLI los resultados exigidos (avanzado · ~40 min).
- Recursos recomendados en GNS3: **4 – 6 GB RAM (FortiAnalyzer + FortiGate)**.

## Topología
**FAZ1** (`fortianalyzer`), **FGT1** (`fortigate`), **SW-LOG** (`vios-l2`), **PC1** (`vpcs`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| FAZ1 | `port1` | `10.99.0.20/24` | — |
| FGT1 | `port1` | `10.99.0.1/24` | — |
| FGT1 | `port2` | `192.168.20.1/24` | — |
| PC1 | `eth0` | `192.168.20.10/24` | 192.168.20.1 |

## Tareas
1. Configura FAZ1 port1 con IP 10.99.0.20/24 y allowaccess ping https ssh.
2. Configura FGT1 port1 en 10.99.0.1/24 y port2 en 192.168.20.1/24.
3. En FGT1, configura `config log fortianalyzer setting` habilitado apuntando a `10.99.0.20` en modo `realtime` y `reliable enable`.
4. Crea una política de firewall en FGT1 de `port2` a `port1` con `set logtraffic all`.
5. Prueba la conexión con `execute log fortianalyzer test-connectivity`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **FGT1**: `show log fortianalyzer setting` *(45 pts)*
- **FGT1**: `show firewall policy` *(25 pts)*
- **FAZ1**: `show system interface port1` *(30 pts)*
