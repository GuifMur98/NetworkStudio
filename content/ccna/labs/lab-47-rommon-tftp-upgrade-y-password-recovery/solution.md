# Solución — Respaldo TFTP, Configuración confreg 0x2102 y Recuperación IOS

## Configuración de SRV-TFTP (Ubuntu / noble-linux)

Prepara la interfaz de red y habilita el servicio TFTP (`tftpd-hpa`) con permisos de escritura en el directorio raíz para recibir el respaldo de `R1`:

```bash
sudo ip addr add 192.168.50.10/24 dev eth0
sudo ip link set eth0 up
sudo ip route add default via 192.168.50.1

sudo apt-get update && sudo apt-get install -y tftpd-hpa
sudo sed -i 's/TFTP_OPTIONS=.*/TFTP_OPTIONS="--secure --create"/' /etc/default/tftpd-hpa
sudo chown -R tftp:tftp /srv/tftp
sudo chmod 775 /srv/tftp
sudo systemctl restart tftpd-hpa
```

## Procedimiento completo de Password Recovery en ROMMON y configuración en R1

Si el acceso administrativo a `R1` estuviera bloqueado por pérdida de contraseña, el procedimiento estándar en ROMMON sigue estos pasos antes de aplicar la configuración final:

```text
! 1. Interrumpir el arranque con secuencia Break (Ctrl+Break) para entrar a ROMMON
rommon 1 > confreg 0x2142
rommon 2 > reset

! 2. Tras iniciar sin cargar startup-config, responder "no" al asistente inicial
Router> enable
Router# copy startup-config running-config
Router# configure terminal
Router(config)# hostname R1
Router(config)# enable secret CiscoRecover2026
Router(config)# config-register 0x2102
Router(config)# interface GigabitEthernet0/0
Router(config-if)# ip address 192.168.50.1 255.255.255.0
Router(config-if)# no shutdown
Router(config-if)# exit
Router(config)# end
Router# copy running-config startup-config
```

## Respaldo por TFTP desde R1

Una vez verificado que `R1` alcanza `192.168.50.10` mediante `ping 192.168.50.10`, exporta la configuración activa al servidor TFTP:

```text
R1# ping 192.168.50.10
R1# copy running-config tftp://192.168.50.10/r1-backup.cfg
Address or name of remote host [192.168.50.10]?
Destination filename [r1-backup.cfg]?
!!
1248 bytes copied in 0.142 secs (8789 bytes/sec)
```

*(Nota: en una recuperación de imagen IOS desde ROMMON también se pueden definir las variables `IP_ADDRESS`, `IP_SUBNET_MASK`, `DEFAULT_GATEWAY`, `TFTP_SERVER` y `TFTP_FILE`, y ejecutar `tftpdnld` para restaurar la imagen en Flash.)*

## Explicación técnica

1. **Registro de configuración (`0x2142` vs `0x2102`)**: Durante una recuperación de contraseña, `confreg 0x2142` instruye a Cisco IOS a omitir la lectura de `startup-config` en NVRAM al arrancar, permitiendo entrar en modo privilegiado sin contraseña y cargar manualmente la configuración con `copy startup-config running-config` para reemplazar únicamente el `enable secret`. Posteriormente es obligatorio restaurar `config-register 0x2102` para que el equipo vuelva a cargar la NVRAM en futuros reinicios.
2. **Conectividad y respaldo TFTP**: Al configurar `Gi0/0` con `192.168.50.1/24` (`no shutdown`) y habilitar `--create` en `tftpd-hpa` sobre `SRV-TFTP` (`192.168.50.10/24`), `R1` puede transferir la configuración en ejecución por UDP/69 mediante `copy running-config tftp://192.168.50.10/r1-backup.cfg`.
3. **Persistencia en NVRAM**: Ejecutar `copy running-config startup-config` asegura que tanto el nuevo `enable secret CiscoRecover2026` como la interfaz `Gi0/0` sobrevivan a un `reload`.

## Verificación esperada

```text
R1# show version | include register
Configuration register is 0x2102

R1# show running-config | include enable|192.168.50.1
enable secret 5 $1$mERr$...
 ip address 192.168.50.1 255.255.255.0
```
