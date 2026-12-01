# Solución Oficial — Rapid PVST+, PortFast y BPDU Guard

## SW-CORE
```cisco
enable
configure terminal
hostname SW-CORE
vlan 10
 name CORP
 exit
spanning-tree mode rapid-pvst
spanning-tree vlan 1,10 root primary
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 spanning-tree guard root
 no shutdown
 exit
interface Vlan10
 ip address 10.10.10.2 255.255.255.0
 no shutdown
end
write memory
```

## SW-ACC1
```cisco
enable
configure terminal
hostname SW-ACC1
vlan 10
 name CORP
 exit
spanning-tree mode rapid-pvst
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 no shutdown
 exit
interface GigabitEthernet0/2
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown
 exit
end
write memory
```

## SW-ACC2
```cisco
enable
configure terminal
hostname SW-ACC2
vlan 10
 name CORP
 exit
spanning-tree mode rapid-pvst
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 no shutdown
end
write memory
```
