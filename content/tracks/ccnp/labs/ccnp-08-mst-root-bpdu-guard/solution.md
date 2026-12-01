```cisco
conf t
spanning-tree mode mst
spanning-tree mst configuration
 name CORP-MST
 revision 1
 instance 1 vlan 10,20
 instance 2 vlan 30,40
spanning-tree mst 1 priority 4096
interface Gi0/2
 spanning-tree guard root
end
```
