# Solución — OSPFv2 de área única

## R1

```text
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 ip address 10.0.12.1 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/1
 ip address 10.0.13.1 255.255.255.252
 no shutdown
exit
interface Loopback0
 ip address 192.168.1.1 255.255.255.0
 no shutdown
exit
router ospf 1
 router-id 1.1.1.1
 auto-cost reference-bandwidth 1000
 passive-interface Loopback0
 network 10.0.12.0 0.0.0.3 area 0
 network 10.0.13.0 0.0.0.3 area 0
 network 192.168.1.0 0.0.0.255 area 0
end
copy running-config startup-config
```

## R2

```text
enable
configure terminal
hostname R2
interface GigabitEthernet0/0
 ip address 10.0.12.2 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/1
 ip address 10.0.23.1 255.255.255.252
 no shutdown
exit
interface Loopback0
 ip address 192.168.2.1 255.255.255.0
 no shutdown
exit
router ospf 1
 router-id 2.2.2.2
 auto-cost reference-bandwidth 1000
 passive-interface Loopback0
 network 10.0.12.0 0.0.0.3 area 0
 network 10.0.23.0 0.0.0.3 area 0
 network 192.168.2.0 0.0.0.255 area 0
end
copy running-config startup-config
```

## R3

```text
enable
configure terminal
hostname R3
interface GigabitEthernet0/0
 ip address 10.0.23.2 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/1
 ip address 10.0.13.2 255.255.255.252
 no shutdown
exit
interface Loopback0
 ip address 192.168.3.1 255.255.255.0
 no shutdown
exit
router ospf 1
 router-id 3.3.3.3
 auto-cost reference-bandwidth 1000
 passive-interface Loopback0
 network 10.0.23.0 0.0.0.3 area 0
 network 10.0.13.0 0.0.0.3 area 0
 network 192.168.3.0 0.0.0.255 area 0
end
copy running-config startup-config
```
