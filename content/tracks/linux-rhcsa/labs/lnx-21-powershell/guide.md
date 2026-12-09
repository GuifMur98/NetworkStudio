# Práctica en consola PowerShell 7 (Cross-Platform)

## Objetivos
- Ejecutar PowerShell 7 (`pwsh`) en Linux aprovechando su *pipeline* orientado a objetos en lugar de texto plano.
- Ordenar y proyectar propiedades de procesos del sistema mediante `Get-Process`, `Sort-Object` y `Select-Object`.
- Filtrar colecciones de objetos con `Where-Object`, realizar pruebas de red con `Test-Connection` y exportar reportes estructurados con `Export-Csv`.

## Topología
Equipos en GNS3: **SRV1** (`noble-linux`), **GW1** (`vios-l3`).

**Enlaces:**
- `SRV1` (puerto `0` / `ens3`) ↔ `GW1` (puerto `0` / `Gi0/0`)

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.100.10/24` | `—` |

## Tareas
1. Inicia una sesión de PowerShell 7 (`pwsh`) en `SRV1` (o ejecuta comandos con `pwsh -Command`) para consultar los procesos activos ordenados de mayor a menor consumo de CPU con `Sort-Object`.
2. Aplica `Where-Object` y `Select-Object` para filtrar o seleccionar propiedades relevantes (como `Name`, `Id`, `CPU` o archivos/conectividad con `Get-ChildItem`/`Test-Connection`) y exporta la tabla resultante en formato CSV a `/tmp/ps_report.csv` con `Export-Csv`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras exportar el archivo CSV; el evaluador automático comprobará en `SRV1`:
- **SRV1**: `test -f /tmp/ps_report.csv && echo PWSH_OK` — espera `PWSH_OK` *(100 pts)*

Inspecciona también el contenido generado del reporte CSV:
```bash
head -n 12 /tmp/ps_report.csv
```

## Preguntas de repaso
- **¿En qué se diferencia fundamentalmente un *pipeline* de PowerShell de un *pipeline* de Bash?** Bash transfiere flujos de texto plano (`stdout` byte a byte) que requieren `grep`/`awk` para parsear columnas, mientras que PowerShell transfiere objetos .NET tipados cuyas propiedades se consultan directamente por nombre.
- **¿Para qué sirve `-NoTypeInformation` en `Export-Csv`?** Evita que PowerShell inserte una primera línea de comentario `#TYPE System.Diagnostics.Process` al inicio del archivo CSV, dejando únicamente los encabezados reales de columna.
- **¿Qué hace `Get-Member` dentro de PowerShell?** Muestra el tipo de objeto que viaja por el *pipeline* junto con todas sus propiedades y métodos disponibles.
