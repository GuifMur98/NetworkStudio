```text
# En SW1
configure terminal
vlan 10
ip dhcp snooping
ip dhcp snooping vlan 10
ip arp inspection vlan 10
interface GigabitEthernet0/0
 switchport mode access
 switchport access vlan 10
 ip dhcp snooping trust
 ip arp inspection trust
!
interface range GigabitEthernet0/1 - 2
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
end
```
