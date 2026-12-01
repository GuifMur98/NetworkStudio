# Solución Oficial — Desafío Maestro CCNA

## SW1
```cisco
enable
configure terminal
hostname SW1
vlan 10
 name DATA
vlan 99
 name MGMT
 exit
interface GigabitEthernet0/0
 switchport trunk encapsulation dot1q
 switchport mode trunk
 no shutdown
 exit
interface GigabitEthernet0/1
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
 switchport port-security
 switchport port-security maximum 2
 switchport port-security violation restrict
 no shutdown
 exit
interface Vlan99
 ip address 192.168.99.2 255.255.255.0
 no shutdown
 exit
ip default-gateway 192.168.99.1
end
write memory
```

## R1-EDGE
```cisco
enable
configure terminal
hostname R1-EDGE
ip domain-name empresa.local
username admin privilege 15 secret Cisco2026!
crypto key generate rsa modulus 2048
ip ssh version 2

interface GigabitEthernet0/0
 no shutdown
 exit
interface GigabitEthernet0/0.10
 encapsulation dot1Q 10
 ip address 192.168.10.1 255.255.255.0
 ip nat inside
 ip access-group NO-TELNET in
 exit
interface GigabitEthernet0/0.99
 encapsulation dot1Q 99
 ip address 192.168.99.1 255.255.255.0
 exit
interface GigabitEthernet0/1
 ip address 203.0.113.2 255.255.255.252
 ip nat outside
 no shutdown
 exit

ip dhcp excluded-address 192.168.10.1 192.168.10.10
ip dhcp pool POOL-VLAN10
 network 192.168.10.0 255.255.255.0
 default-router 192.168.10.1
 dns-server 8.8.8.8
 exit

ip access-list extended NO-TELNET
 deny tcp 192.168.10.0 0.0.0.255 any eq 23
 permit ip any any
 exit

access-list 1 permit 192.168.10.0 0.0.0.255
ip nat inside source list 1 interface GigabitEthernet0/1 overload
ip route 0.0.0.0 0.0.0.0 203.0.113.1

line vty 0 4
 login local
 transport input ssh
 exit
end
write memory
```

## R2-ISP & PC-USER
```cisco
! R2-ISP:
hostname R2-ISP
interface GigabitEthernet0/0
 ip address 203.0.113.1 255.255.255.252
 no shutdown
interface Loopback0
 ip address 8.8.8.8 255.255.255.255

! PC-USER (VPCS):
PC-USER> ip dhcp
PC-USER> ping 8.8.8.8
```
