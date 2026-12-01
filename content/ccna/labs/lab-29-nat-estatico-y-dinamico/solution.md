# Solución Oficial — NAT Estático y NAT Dinámico

## R1-NAT
```cisco
enable
configure terminal
hostname R1-NAT

interface GigabitEthernet0/0
 ip address 203.0.113.2 255.255.255.248
 ip nat outside
 no shutdown
 exit
interface GigabitEthernet0/1
 ip address 172.16.50.1 255.255.255.0
 ip nat inside
 no shutdown
 exit
interface GigabitEthernet0/2
 ip address 192.168.10.1 255.255.255.0
 ip nat inside
 no shutdown
 exit

ip route 0.0.0.0 0.0.0.0 203.0.113.1
ip nat inside source static 172.16.50.10 203.0.113.5
access-list 1 permit 192.168.10.0 0.0.0.255
ip nat pool POOL-CORP 203.0.113.3 203.0.113.4 netmask 255.255.255.248
ip nat inside source list 1 pool POOL-CORP
end
write memory
```

## ISP
```cisco
enable
configure terminal
hostname ISP
interface GigabitEthernet0/0
 ip address 203.0.113.1 255.255.255.248
 no shutdown
 exit
interface Loopback0
 ip address 8.8.8.8 255.255.255.255
 exit
end
write memory
```

## VPCS (SRV-DMZ y PC1)
```text
SRV-DMZ> ip 172.16.50.10/24 172.16.50.1
PC1> ip 192.168.10.10/24 192.168.10.1
```
