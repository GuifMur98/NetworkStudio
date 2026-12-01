```bash
pwsh -Command "Get-Process | Sort-Object CPU -Descending | Select-Object -First 10 Name,Id,CPU | Export-Csv -Path /tmp/ps_report.csv -NoTypeInformation"
```
