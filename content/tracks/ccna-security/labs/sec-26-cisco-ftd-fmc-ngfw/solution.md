### Consola clish FTD1
```text
> configure network ipv4 manual 10.10.0.10 255.255.255.0 10.10.0.1
> configure manager add 10.10.0.20 LabKey2026
> show managers
```
En FMC1 (`https://10.10.0.20`), ve a **Devices -> Device Management -> Add Device**, introduce IP `10.10.0.10`, clave `LabKey2026` y asigna la Access Control Policy inicial.
