### Práctica en consola PowerShell 7 (Cross-Platform)
Domina cmdlets orientados a objetos (Get-Process, Get-ChildItem, Where-Object, Select-Object, Test-Connection, Export-Csv).

#### Comandos clave
```bash
pwsh -Command "Get-Process | Sort-Object CPU -Descending | Select-Object -First 10 Name,Id,CPU | Export-Csv -Path /tmp/ps_report.csv -NoTypeInformation"
```
