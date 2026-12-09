---
title: "PowerShell 7 en GNU/Linux: Objetos, Pipelines y Diagnóstico Cross-Platform"
order: 1
duration: 40
objectives:
  - "Comprender la diferencia entre pipelines de texto en Bash (`grep`/`awk`/`sed`) y pipelines de objetos .NET en PowerShell 7 (`pwsh`)."
  - "Utilizar cmdlets esenciales de administración (`Get-Process`, `Get-ChildItem`, `Where-Object`, `Select-Object`, `Sort-Object`) sobre sistemas Linux."
  - "Ejecutar diagnósticos de red y exportar reportes estructurados (`Test-Connection`, `Export-Csv`, `ConvertTo-Json`) en flujos híbridos Linux/Windows."
examTopics:
  - "PowerShell 7"
  - "Object Pipeline"
  - "Test-Connection"
lab: "lnx-21-powershell"
quiz:
  - q: "¿Cuál es la diferencia fundamental entre el operador pipe (`|`) en Bash y en PowerShell 7?"
    options:
      - "Bash transmite flujos de texto plano sin estructura, mientras que PowerShell transmite objetos .NET tipados con propiedades y métodos."
      - "PowerShell solo funciona con archivos CSV y Bash únicamente con JSON."
      - "El pipe de PowerShell ejecuta los comandos en paralelo sin esperar salida."
      - "No existe diferencia; ambos convierten toda la salida a cadenas ASCII antes de pasarla al siguiente comando."
    answer: 0
    explain: "En PowerShell, cada elemento que cruza el pipeline es un objeto .NET completo, lo que permite filtrar directamente por propiedades como `.CPU` o `.Length` sin usar `awk` ni `cut`."
  - q: "¿Qué cmdlet permite inspeccionar todas las propiedades y métodos disponibles de los objetos que salen de `Get-Process`?"
    options:
      - "Get-Member (`gm`)"
      - "Show-Text"
      - "Export-Csv"
      - "Test-Connection"
    answer: 0
    explain: "`Get-Process | Get-Member` revela el tipo .NET (`System.Diagnostics.Process`) y todas sus propiedades y métodos consultables en el pipeline."
  - q: "¿Qué bloque de sintaxis en `Where-Object` representa al objeto actual que está atravesando el pipeline?"
    options:
      - "`$_` (o `$PSItem`)"
      - "`$0`"
      - "`$ARGV`"
      - "`@this`"
    answer: 0
    explain: "Dentro de un bloque `{ ... }` en `Where-Object` o `ForEach-Object`, la variable automática `$_` (equivalente a `$PSItem`) referencia al objeto actual del pipeline."
  - q: "¿Qué parámetro debe agregarse a `Export-Csv` si deseas sobrescribir o generar un archivo limpio sin la cabecera de tipo `#TYPE` en versiones compatibles?"
    options:
      - "`-NoTypeInformation`"
      - "`-RawText`"
      - "`-PlainBash`"
      - "`-ForceHeader`"
    answer: 0
    explain: "`-NoTypeInformation` omite la línea de metadatos `#TYPE` al inicio del archivo CSV (en PowerShell 7 es el comportamiento predeterminado, pero sigue siendo buena práctica explícita para compatibilidad)."
---

## Para qué sirve este tema

En entornos empresariales híbridos, los administradores de sistemas Linux y los ingenieros de redes conviven diariamente con servidores GNU/Linux (Ubuntu/RHEL), dispositivos de red con APIs REST/RESTCONF y estaciones o controladores Windows. **PowerShell 7 (`pwsh`)** es multiplataforma, código abierto sobre **.NET** y permite reutilizar exactamente los mismos scripts de inventario, auditoría y automatización tanto en Ubuntu o Rocky Linux como en Windows Server.

A diferencia de Bash —donde cada herramienta (`ps`, `ls`, `ss`, `df`) imprime columnas de texto formateado que debes recortar con `grep`, `awk`, `cut` y `sed`— en PowerShell 7 cada cmdlet emite **objetos .NET estructurados**. Esto elimina la fragilidad de parsear espacios en nombres de archivo, cambios de idioma (`LANG`) o columnas truncadas, permitiendo consultar directamente propiedades tipadas y métodos en memoria.

## 1. Bash (Texto) vs PowerShell 7 (Objetos)

La diferencia fundamental radica en lo que viaja por el operador pipe (`|`). En un shell POSIX tradicional el pipe conecta flujos de bytes sin esquema; en `pwsh`, conecta colecciones de objetos tipados donde el siguiente cmdlet recibe propiedades listas para evaluar o proyectar.

| Aspecto | Bash / POSIX Shell | PowerShell 7 (`pwsh`) |
| :--- | :--- | :--- |
| **Unidad en el pipeline** | Flujo de bytes / líneas de texto plano | Objetos .NET tipados con propiedades y métodos |
| **Filtrado de campos** | `grep`, `awk '{print $3}'`, `cut -d:` | `Where-Object { $_.CPU -gt 10 }` |
| **Selección y orden** | `sort -k`, `head -n` | `Sort-Object CPU -Descending \| Select-Object -First 5` |
| **Agrupación y cálculo** | `uniq -c`, bucles `awk` | `Group-Object`, `Measure-Object -Sum -Average` |
| **Exportación estructurada** | Formateo manual con `printf` o `jq` | Nativa: `Export-Csv`, `ConvertTo-Json`, `ConvertFrom-Json` |
| **Sensibilidad a mayúsculas** | Sensible en comandos y rutas | Cmdlets/parámetros insensibles; rutas en Linux sí son sensibles |

## 2. Anatomía Verbo-Sustantivo, Inspección y Pipelines de Objetos

Todos los cmdlets siguen la convención **`Verbo-Sustantivo`** usando verbos aprobados (`Get-`, `Set-`, `New-`, `Remove-`, `Test-`, `Export-`, `Invoke-`). Cuando no recuerdes qué propiedades expone un comando en Linux, encadena **`Get-Member`** (alias `gm`) para inspeccionar su clase .NET real.

Para transformar datos dentro del pipeline intervienen cuatro cmdlets esenciales:
- **`Where-Object` (alias `?` / `where`):** Filtra objetos evaluando la variable automática **`$_`** (equivalente a `$PSItem`), que representa al elemento actual cruzando el pipe.
- **`Sort-Object` (`sort`):** Ordena numérica o alfabéticamente por una o más propiedades (`-Descending`).
- **`Select-Object` (`select`):** Proyecta únicamente las columnas requeridas, recorta resultados (`-First 5`) o crea **propiedades calculadas** mediante tablas hash `@{Name='...'; Expression={...}}`.
- **`ForEach-Object` (`%`) y `Measure-Object`:** Iteran sobre cada objeto o calculan totales y promedios sin parseo manual.

```powershell
# Iniciar PowerShell 7 desde Bash en Linux
pwsh

# Descubrir tipo .NET y propiedades de procesos en Linux
Get-Process | Get-Member -MemberType Property

# Top 5 procesos por uso de CPU exportados limpiamente a CSV
Get-Process |
  Sort-Object -Property CPU -Descending |
  Select-Object -First 5 -Property Name, Id, CPU, WorkingSet64 |
  Export-Csv -Path /tmp/ps_report.csv -NoTypeInformation

# Listar archivos mayores a 100 KB en /var/log con tamaño calculado en KB
Get-ChildItem -Path /var/log -File -Recurse -ErrorAction SilentlyContinue |
  Where-Object { $_.Length -gt 100KB } |
  Sort-Object Length -Descending |
  Select-Object FullName, @{Name='SizeKB'; Expression={[math]::Round($_.Length / 1KB, 2)}}
```

## 3. Diagnóstico de Red, APIs REST e Interoperabilidad Linux

PowerShell 7 integra cmdlets nativos multiplataforma para pruebas ICMP, verificación de sockets TCP y consumo de APIs REST sin depender de wrappers externos. Además, dentro de `pwsh` en Linux puedes ejecutar binarios nativos del sistema operativo (`ip`, `ss`, `systemctl`, `df`) y convertir su salida JSON (`ip -j route`) directamente en objetos manipulables con `ConvertFrom-Json`.

```powershell
# Probar conectividad ICMP hacia el gateway y leer propiedades de latencia
Test-Connection -TargetName 192.168.100.1 -Count 3 |
  Select-Object Address, Latency, Status

# Verificar disponibilidad de un puerto TCP específico (ej. SSH 22 o HTTPS 443)
Test-Connection -TargetName 192.168.100.1 -TcpPort 22

# Consultar una API REST (ej. controlador GNS3 o RESTCONF) como objeto nativo
$version = Invoke-RestMethod -Uri "http://localhost:80/v2/version" -Method Get
$version | ConvertTo-Json -Depth 3

# Interoperabilidad: leer tabla de ruteo de iproute2 en JSON dentro de pwsh
$routes = ip -j route show | ConvertFrom-Json
$routes | Select-Object dst, gateway, dev
```

Si deseas ejecutar scripts `.ps1` directamente desde cron o la terminal Bash de Linux como cualquier otro ejecutable, añade el *shebang* `#!/usr/bin/env pwsh` en la primera línea del archivo y otorga permiso de ejecución con `chmod +x script.ps1`.

## Errores comunes

- **Tratar objetos de `pwsh` como texto plano:** Encadenar `grep` o expresiones regulares sobre la salida visual de `Get-Process` falla cuando la consola trunca nombres con `...`. Filtra siempre antes con `Where-Object`.
- **Colocar `Format-Table` o `Format-List` en medio del pipeline:** Los cmdlets `Format-*` destruyen el objeto .NET original y lo reemplazan por objetos internos de formato visual; úsalos **únicamente al final** del pipeline y nunca antes de `Export-Csv`, `ConvertTo-Json` o `Where-Object`.
- **Asumir rutas insensibles a mayúsculas en Linux:** Aunque los cmdlets y parámetros (`get-process`, `Get-Process`) no distinguen mayúsculas, el sistema de archivos ext4 o XFS de Linux sí diferencia `/tmp/Report.csv` de `/tmp/report.csv`.
- **Olvidar `-Depth` en `ConvertTo-Json`:** Por defecto `ConvertTo-Json` solo serializa 2 niveles de profundidad en objetos anidados; para respuestas de APIs complejas especifica `-Depth 5` o superior.

## Checklist antes de avanzar

- [ ] Sé abrir `pwsh` en Linux, crear scripts ejecutables con `#!/usr/bin/env pwsh` y explorar propiedades con `Get-Member`.
- [ ] Domino el filtrado con `Where-Object { $_.<Propiedad> ... }`, ordenamiento con `Sort-Object` y propiedades calculadas en `Select-Object`.
- [ ] Evito colocar `Format-Table` antes de `Export-Csv` o `ConvertTo-Json` y ajusto `-Depth` al serializar JSON anidado.
- [ ] Ejecuto diagnósticos `Test-Connection` (ICMP y `-TcpPort`), consultas `Invoke-RestMethod` e interoperabilidad `ip -j | ConvertFrom-Json` desde Linux.
