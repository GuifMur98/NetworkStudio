```cisco
conf t
spanning-tree portfast default
spanning-tree portfast bpduguard default
interface range Gi0/0 - 1
 switchport mode access
 switchport port-security
 switchport port-security maximum 2
 switchport port-security mac-address sticky
 switchport port-security violation restrict
interface Gi0/2
 spanning-tree guard root
end
```
