# Security Fabric Integrador: Root FGT, Downstream FGT y FortiAnalyzer

## Objetivos
- Unifica FGT-ROOT, FGT-BRANCH y FAZ1 bajo un dominio Fortinet Security Fabric (CSF) compartido con telemetría activa.
- Configurar, verificar y validar por CLI los resultados exigidos (avanzado · ~50 min).
- Recursos recomendados en GNS3: **5 – 6 GB RAM (2x FortiGate + FortiAnalyzer)**.

## Topología
**FGT-ROOT** (`fortigate`), **FAZ1** (`fortianalyzer`), **FGT-BRANCH** (`fortigate`), **SW-CORE** (`vios-l2`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| FGT-ROOT | `port1` | `10.100.0.1/24` | — |
| FAZ1 | `port1` | `10.100.0.20/24` | — |
| FGT-BRANCH | `port1` | `10.100.0.2/24` | — |

## Tareas
1. Habilita `allowaccess ping https ssh fabric` en port1 de FGT-ROOT y FGT-BRANCH.
2. Registra ambos firewalls en FAZ1 (`10.100.0.20`) dentro de `config log fortianalyzer setting`.
3. Configura `config system csf` en FGT-ROOT como grupo `FABRIC-CORP` (`upstream` vacío = Root).
4. Configura `config system csf` en FGT-BRANCH apuntando a `set upstream 10.100.0.1`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **FGT-ROOT**: `show system csf` *(35 pts)*
- **FGT-BRANCH**: `show system csf` *(35 pts)*
- **FGT-ROOT**: `show log fortianalyzer setting` *(30 pts)*
