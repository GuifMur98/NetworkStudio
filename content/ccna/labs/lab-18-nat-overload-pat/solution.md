# Solución — NAT Overload (PAT)

## R1

```text
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 description WAN al ISP
 ip address 203.0.113.2 255.255.255.252
 ip nat outside
 no shutdown
exit
interface GigabitEthernet0/1
 description LAN Interna
 ip address 192.168.1.1 255.255.255.0
 ip nat inside
 no shutdown
exit
ip route 0.0.0.0 0.0.0.0 203.0.113.1
access-list 1 permit 192.168.1.0 0.0.0.255
ip nat inside source list 1 interface GigabitEthernet0/0 overload
end
copy running-config startup-config
```

## ISP

```text
enable
configure terminal
hostname ISP
interface GigabitEthernet0/0
 ip address 203.0.113.1 255.255.255.252
 no shutdown
exit
interface Loopback0
 ip address 8.8.8.8 255.255.255.255
 no shutdown
end
copy running-config startup-config
```
