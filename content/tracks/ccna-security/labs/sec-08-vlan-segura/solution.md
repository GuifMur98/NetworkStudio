```cisco
conf t
vlan 99
 name MGMT
vlan 999
 name BLACKHOLE
interface Gi0/2
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport nonegotiate
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,99
interface Gi0/3
 switchport mode access
 switchport access vlan 999
 shutdown
end
```
