# Solución — Integrador 3

## HQ-EDGE

```text
enable
configure terminal
hostname HQ-EDGE
interface GigabitEthernet0/0
 description WAN hacia ISP
 ip address 203.0.113.2 255.255.255.252
 ip nat outside
 no shutdown
exit
interface GigabitEthernet0/1
 description Hacia Red Interna
 ip address 10.0.12.1 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/2
 description Red Servidores DMZ
 ip address 192.168.100.1 255.255.255.0
 ip nat inside
 no shutdown
exit
ip route 0.0.0.0 0.0.0.0 203.0.113.1
ip route 172.16.0.0 255.255.252.0 10.0.12.2
ip nat inside source static 192.168.100.50 203.0.113.3
access-list 1 permit 192.168.100.0 0.0.0.255
ip nat inside source list 1 interface GigabitEthernet0/0 overload
end
copy running-config startup-config
```
