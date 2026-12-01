# Solución — OSPF multiárea

## R1

```text
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 ip address 10.0.1.1 255.255.255.252
 no shutdown
exit
interface Loopback0
 ip address 172.16.1.1 255.255.255.0
 no shutdown
exit
router ospf 1
 router-id 1.1.1.1
 passive-interface Loopback0
 network 10.0.1.0 0.0.0.3 area 0
 network 172.16.1.0 0.0.0.255 area 0
end
copy running-config startup-config
```

## R2-ABR

```text
enable
configure terminal
hostname R2-ABR
interface GigabitEthernet0/0
 description Enlace hacia Area 0
 ip address 10.0.1.2 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/1
 description Enlace hacia Area 10
 ip address 10.0.2.1 255.255.255.252
 no shutdown
exit
interface Loopback0
 ip address 172.16.2.1 255.255.255.0
 no shutdown
exit
router ospf 1
 router-id 2.2.2.2
 passive-interface Loopback0
 network 10.0.1.0 0.0.0.3 area 0
 network 172.16.2.0 0.0.0.255 area 0
 network 10.0.2.0 0.0.0.3 area 10
end
copy running-config startup-config
```

## R3

```text
enable
configure terminal
hostname R3
interface GigabitEthernet0/0
 description Enlace hacia Area 10
 ip address 10.0.2.2 255.255.255.252
 no shutdown
exit
interface Loopback0
 ip address 172.16.3.1 255.255.255.0
 no shutdown
exit
router ospf 1
 router-id 3.3.3.3
 passive-interface Loopback0
 network 10.0.2.0 0.0.0.3 area 10
 network 172.16.3.0 0.0.0.255 area 10
end
copy running-config startup-config
```
