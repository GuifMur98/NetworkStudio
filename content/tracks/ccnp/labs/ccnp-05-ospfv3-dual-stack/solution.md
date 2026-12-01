```cisco
conf t
ipv6 unicast-routing
router ospfv3 1
 router-id 1.1.1.1
 address-family ipv6 unicast
 exit-address-family
 address-family ipv4 unicast
 exit-address-family
interface Gi0/0
 ospfv3 1 ipv6 area 0
 ospfv3 1 ipv4 area 0
end
```
