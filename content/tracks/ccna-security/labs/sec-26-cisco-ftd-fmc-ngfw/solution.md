### Consola clish FTD1 y Gestión en FMC1
```text
> configure network ipv4 manual 10.10.0.10 255.255.255.0 10.10.0.1
> configure manager add 10.10.0.20 LabKey2026
> show network
> show managers
```

### Pasos en FMC1 y Explicación Técnica
1. En la consola de **FMC1**, verifica `eth0` en `10.10.0.20/24` y accede a su interfaz web (`https://10.10.0.20`).
2. Navega a **Devices -> Device Management -> Add -> Add Device**, introduce IP `10.10.0.10`, clave de registro `LabKey2026` y asigna la *Access Control Policy* inicial.
3. El comando `configure manager add` habilita el demonio `sftunnel` en **FTD1** sobre TCP/8305 hacia `10.10.0.20`; una vez completado el intercambio de certificados, `show managers` muestra estado `Completed` y el sensor queda listo para recibir reglas NGFW, zonas e IPS desde **FMC1**.
