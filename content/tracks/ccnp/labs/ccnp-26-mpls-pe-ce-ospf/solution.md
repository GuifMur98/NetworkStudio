```cisco
conf t
router ospf 10 vrf CUST-A
 redistribute bgp 65000 subnets
router bgp 65000
 address-family ipv4 vrf CUST-A
  redistribute ospf 10 match internal external 1 external 2
end
```
