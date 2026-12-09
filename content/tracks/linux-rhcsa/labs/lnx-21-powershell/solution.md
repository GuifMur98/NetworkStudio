# Solución — Práctica en consola PowerShell 7 (Cross-Platform)

## Comandos completos (`SRV1`)

```bash
pwsh -NoProfile -Command '
  Get-Process |
    Where-Object { $null -ne $_.CPU } |
    Sort-Object -Property CPU -Descending |
    Select-Object -First 10 -Property Name, Id, CPU, WorkingSet64 |
    Export-Csv -Path /tmp/ps_report.csv -NoTypeInformation
'
```

*(Práctica complementaria de archivos y red en `pwsh`)*:
```powershell
Get-ChildItem -Path /etc -Filter *.conf -ErrorAction SilentlyContinue |
  Where-Object { $_.Length -gt 1024 } |
  Select-Object Name, Length

Test-Connection -TargetName 127.0.0.1 -Count 2
```

## Explicación técnica
- `Get-Process` devuelve objetos `System.Diagnostics.Process` con propiedades numéricas nativas (`Id`, `CPU`, `WorkingSet64`), eliminando la necesidad de dividir texto por espacios como ocurre en tuberías POSIX.
- `Where-Object { $null -ne $_.CPU }` filtra hilos del kernel sin tiempo de CPU reportado, y `Sort-Object -Property CPU -Descending` ordena numéricamente antes de recortar los 10 mayores consumidores con `Select-Object -First 10`.
- `Export-Csv -Path /tmp/ps_report.csv -NoTypeInformation` serializa cada objeto seleccionado en una fila CSV limpia con encabezados estándar, lista para auditoría o ingesta externa.

## Verificación esperada
```bash
test -f /tmp/ps_report.csv && echo PWSH_OK
# PWSH_OK

head -n 5 /tmp/ps_report.csv
# "Name","Id","CPU","WorkingSet64"
# "systemd","1","1.45","12582912"
# ...
```
