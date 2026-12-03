# FortiManager: Registro Centralizado (FGFM) y Policy Push a FortiGate

## Objetivos
- Enlaza un FortiGate gestionado hacia FortiManager mediante el protocolo FGFM TCP/541, autoriza el dispositivo en el ADOM raíz y valida la sincronización centralizada.
- Configurar, verificar y validar por CLI los resultados exigidos (avanzado · ~45 min).
- Recursos recomendados en GNS3: **4 – 6 GB RAM (FortiManager + FortiGate)**.

## Topología
**FMG1** (`fortimanager`), **FGT1** (`fortigate`), **SW-MGMT** (`vios-l2`), **PC1** (`vpcs`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| FMG1 | `port1` | `10.99.0.10/24` | — |
| FGT1 | `port1 (MGMT)` | `10.99.0.1/24` | — |
| FGT1 | `port2 (LAN)` | `192.168.10.1/24` | — |
| PC1 | `eth0` | `192.168.10.10/24` | 192.168.10.1 |

## Tareas
1. Configura port1 de FMG1 en 10.99.0.10/24 con allowaccess ping https ssh fgfm.
2. Configura port1 de FGT1 en 10.99.0.1/24 con allowaccess ping https ssh fgfm y port2 en 192.168.10.1/24.
3. En FGT1, habilita `config system central-management` apuntando a `fmg 10.99.0.10`.
4. En FMG1, habilita `config system admin setting` / web-apps y autoriza FGT1 como dispositivo gestionado.
5. Verifica conectividad FGFM desde FGT1 (`diagnose fdsm central-mgmt-status`).

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **FGT1**: `show system central-management` *(40 pts)*
- **FGT1**: `show system interface port1` *(30 pts)*
- **FMG1**: `show system interface port1` *(30 pts)*
