```cisco
conf t
router bgp 65000
 address-family ipv4 vrf CUST-A
  neighbor 192.168.100.2 remote-as 65100
  neighbor 192.168.100.2 as-override
end
```
