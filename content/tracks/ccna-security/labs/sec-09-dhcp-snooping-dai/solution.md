```cisco
conf t
ip dhcp snooping
ip dhcp snooping vlan 1,10
no ip dhcp snooping information option
ip arp inspection vlan 1,10
interface Gi0/2
 ip dhcp snooping trust
 ip arp inspection trust
interface range Gi0/0 - 1
 ip dhcp snooping limit rate 15
end
```
