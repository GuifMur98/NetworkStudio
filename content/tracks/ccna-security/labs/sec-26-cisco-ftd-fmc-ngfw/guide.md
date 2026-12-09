# Cisco FTD + FMC: Registro sftunnel, Zonas NGFW y Despliegue de Políticas

## Objetivos
- Despliega Cisco Firepower Threat Defense (FTD) junto a Firepower Management Center (FMC), configura direccionamiento de gestión e integra el sensor vía TCP/8305.
- Configurar, verificar y validar por CLI los resultados exigidos (avanzado · ~55 min).
- Recursos recomendados en GNS3: **8 – 10 GB RAM (Cisco FTD + FMC)**.

## Topología
**FMC1** (`cisco-fmc-6-7-0-65`), **FTD1** (`cisco-ftd-7-3-1-19`), **SW-MGMT** (`vios-l2`), **PC1** (`vpcs`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| FMC1 | `eth0 (Management)` | `10.10.0.20/24` | — |
| FTD1 | `Management0/0` | `10.10.0.10/24` | — |
| FTD1 | `Gi0/0 (Inside)` | `192.168.100.1/24` | — |
| PC1 | `eth0` | `192.168.100.10/24` | 192.168.100.1 |

## Tareas
1. Completa el asistente inicial en FTD1 asignando IP de gestión 10.10.0.10/24 y manager 10.10.0.20.
2. Configura Management eth0 de FMC1 en 10.10.0.20/24.
3. Ejecuta `configure manager add 10.10.0.20 LabKey2026` en clish de FTD1.
4. En la consola web de FMC1, registra FTD1 y verifica `show managers` en estado Completed.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **FTD1**: `show network` *(50 pts)*
- **FTD1**: `show managers` *(50 pts)*

## Preguntas de repaso
1. **¿Qué puerto TCP utiliza el canal cifrado `sftunnel` entre un sensor FTD y el FMC?**
   - TCP `8305` (túnel bidireccional TLS/IPsec de gestión, despliegue de políticas y envío de eventos).
2. **¿Qué función cumple la clave de registro (`LabKey2026`) al ejecutar `configure manager add`?**
   - Autentica mutuamente el sensor FTD y el FMC durante el emparejamiento inicial para evitar registros no autorizados.
3. **¿Por qué no se deben configurar políticas de acceso directamente en el FTD si está gestionado por FMC?**
   - El FMC actúa como fuente única de verdad y sobrescribirá cualquier configuración local al desplegar políticas desde el panel centralizado.
