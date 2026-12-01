```cisco
conf t
ip access-list extended ACL-ROUTING
 permit ospf any any
 permit tcp any any eq bgp
class-map CM-ROUTING
 match access-group name ACL-ROUTING
policy-map PM-COPP
 class CM-ROUTING
  police 500000 conform-action transmit exceed-action transmit
control-plane
 service-policy input PM-COPP
end
```
