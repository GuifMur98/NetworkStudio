# Solución — Rutas estáticas y flotantes

## R1

```text
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 description Enlace Primario a R2
 ip address 10.0.12.1 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/1
 description Enlace Flotante a R2
 ip address 10.0.21.1 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/2
 description LAN 1
 ip address 192.168.1.1 255.255.255.0
 no shutdown
exit
ip route 192.168.2.0 255.255.255.0 10.0.12.2
ip route 192.168.2.0 255.255.255.0 10.0.21.2 10
end
copy running-config startup-config
```

## R2

```text
enable
configure terminal
hostname R2
interface GigabitEthernet0/0
 description Enlace Primario a R1
 ip address 10.0.12.2 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/1
 description Enlace Flotante a R1
 ip address 10.0.21.2 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/2
 description LAN 2
 ip address 192.168.2.1 255.255.255.0
 no shutdown
exit
ip route 192.168.1.0 255.255.255.0 10.0.12.1
ip route 192.168.1.0 255.255.255.0 10.0.21.1 10
end
copy running-config startup-config
```
