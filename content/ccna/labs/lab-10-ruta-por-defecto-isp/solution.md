# Solución — Ruta por defecto hacia ISP

## R1

```text
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 description WAN hacia ISP
 ip address 203.0.113.2 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/1
 description LAN Interna
 ip address 192.168.1.1 255.255.255.0
 no shutdown
exit
ip route 0.0.0.0 0.0.0.0 203.0.113.1
end
copy running-config startup-config
```

## ISP

```text
enable
configure terminal
hostname ISP
interface GigabitEthernet0/0
 description Enlace hacia Cliente R1
 ip address 203.0.113.1 255.255.255.252
 no shutdown
exit
interface Loopback0
 description Servidor Publico DNS
 ip address 8.8.8.8 255.255.255.255
 no shutdown
exit
ip route 192.168.1.0 255.255.255.0 203.0.113.2
end
copy running-config startup-config
```
