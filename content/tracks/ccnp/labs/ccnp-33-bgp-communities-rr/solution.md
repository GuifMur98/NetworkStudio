```cisco
conf t
ip bgp-community new-format
route-map MARK-CUST permit 10
 set community 65000:100 additive
router bgp 65000
 neighbor 4.4.4.4 send-community both
end
```
