# Solución Oficial — Rutas Flotantes e IP SLA

## R1-BRANCH
```cisco
enable
configure terminal
hostname R1-BRANCH
interface GigabitEthernet0/0
 ip address 10.1.0.2 255.255.255.252
 no shutdown
 exit
interface GigabitEthernet0/1
 ip address 10.2.0.2 255.255.255.252
 no shutdown
 exit
interface Loopback0
 ip address 192.168.10.1 255.255.255.0
 exit

ip sla 1
 icmp-echo 8.8.8.8 source-interface GigabitEthernet0/0
 frequency 5
 exit
ip sla schedule 1 life forever start-time now

track 1 ip sla 1 reachability
 exit

ip route 0.0.0.0 0.0.0.0 10.1.0.1 track 1
ip route 0.0.0.0 0.0.0.0 10.2.0.1 250
end
write memory
```

## ISP-PRIMARIO & ISP-BACKUP
```cisco
! ISP-PRIMARIO
hostname ISP-PRIMARIO
interface GigabitEthernet0/0
 ip address 10.1.0.1 255.255.255.252
 no shutdown
interface Loopback0
 ip address 8.8.8.8 255.255.255.255
ip route 192.168.10.0 255.255.255.0 10.1.0.2

! ISP-BACKUP
hostname ISP-BACKUP
interface GigabitEthernet0/0
 ip address 10.2.0.1 255.255.255.252
 no shutdown
interface Loopback0
 ip address 1.1.1.1 255.255.255.255
ip route 192.168.10.0 255.255.255.0 10.2.0.2
```
