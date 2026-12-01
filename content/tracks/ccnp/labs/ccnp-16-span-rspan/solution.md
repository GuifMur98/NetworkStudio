```cisco
conf t
vlan 900
 remote-span
monitor session 1 source interface Gi0/0
monitor session 1 destination remote vlan 900
end
```
