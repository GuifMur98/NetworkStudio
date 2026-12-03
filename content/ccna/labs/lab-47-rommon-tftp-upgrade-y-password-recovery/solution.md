# Solución — Lab 47 (Respaldo TFTP y Registro 0x2102)

```cisco
R1(config)# enable secret CiscoRecover2026
R1(config)# config-register 0x2102
R1(config)# interface GigabitEthernet0/0
R1(config-if)# ip address 192.168.50.1 255.255.255.0
R1(config-if)# no shutdown
R1# copy running-config startup-config
```
