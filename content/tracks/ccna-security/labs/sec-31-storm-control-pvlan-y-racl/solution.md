### SW-ACC
```text
configure terminal
vlan 10,20
interface GigabitEthernet0/0
 switchport trunk encapsulation dot1q
 switchport mode trunk
!
interface range GigabitEthernet0/1 - 2
 switchport mode access
 switchport port-security
 switchport port-security maximum 2
 switchport port-security mac-address sticky
 switchport port-security violation restrict
 storm-control broadcast level 10.00
 storm-control multicast level 15.00
!
interface GigabitEthernet0/1
 switchport access vlan 10
interface GigabitEthernet0/2
 switchport access vlan 20
end
```
### R-CORE
```text
configure terminal
interface GigabitEthernet0/0
 no shutdown
interface GigabitEthernet0/0.10
 encapsulation dot1Q 10
 ip address 10.30.10.1 255.255.255.0
interface GigabitEthernet0/0.20
 encapsulation dot1Q 20
 ip address 10.30.20.1 255.255.255.0
 ip access-group ACL-ISOLATE-20 in
!
ip access-list extended ACL-ISOLATE-20
 deny ip 10.30.20.0 0.0.0.255 10.30.10.0 0.0.0.255
 permit ip any any
end
```
