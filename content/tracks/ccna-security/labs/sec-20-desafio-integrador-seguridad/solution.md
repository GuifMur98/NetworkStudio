```cisco
! R1-EDGE
conf t
ip domain-name sec.corp
crypto key generate rsa modulus 2048
ip ssh version 2
interface Gi0/0
 ip addr 203.0.113.1 255.255.255.252
 no shut
end

! ASA1
conf t
interface Gi0/0
 nameif outside
 security-level 0
 ip addr 203.0.113.2 255.255.255.252
 no shut
interface Gi0/1
 nameif inside
 security-level 100
 ip addr 10.10.10.1 255.255.255.0
 no shut
interface Gi0/2
 nameif dmz
 security-level 50
 ip addr 172.16.10.1 255.255.255.0
 no shut
end

! SW1
conf t
ip dhcp snooping
ip dhcp snooping vlan 1
spanning-tree portfast default
spanning-tree portfast bpduguard default
end
```
