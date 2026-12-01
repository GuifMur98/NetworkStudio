```cisco
conf t
mpls ip
mpls label protocol ldp
mpls ldp router-id Loopback0 force
interface Gi0/0
 mpls ip
interface Gi0/1
 mpls ip
end
```
