# Respaldo TFTP, Configuración confreg 0x2102 y Recuperación IOS

## Objetivos
- Configura conectividad hacia servidor TFTP en Linux, realiza copia de respaldo desde IOS y valida el registro de arranque 0x2102.
- Configurar, verificar y validar por CLI los resultados exigidos (Básico · ~35 min).
- Recursos recomendados en GNS3: **2 GB RAM (IOSv + Linux TFTP)**.

## Topología
**R1** (`vios-l3`), **SRV-TFTP** (`noble-linux`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| R1 | `Gi0/0` | `192.168.50.1/24` | — |
| SRV-TFTP | `eth0` | `192.168.50.10/24` | 192.168.50.1 |

## Tareas
1. Configurar IP 192.168.50.1/24 en R1 Gi0/0 y enable secret CiscoRecover2026.
2. Asegurar que R1 arranque con config-register 0x2102 guardado en startup-config.
3. Exportar la configuración con 'copy running-config tftp://192.168.50.10/r1-backup.cfg'.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **R1**: `show version` *(50 pts)*
- **R1**: `show running-config` *(50 pts)*
