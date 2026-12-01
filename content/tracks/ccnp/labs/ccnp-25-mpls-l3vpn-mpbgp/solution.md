```cisco
conf t
vrf definition CUST-A
 rd 65000:100
 route-target export 65000:100
 route-target import 65000:100
 address-family ipv4
router bgp 65000
 neighbor 4.4.4.4 remote-as 65000
 neighbor 4.4.4.4 update-source Loopback0
 address-family vpnv4
  neighbor 4.4.4.4 activate
  neighbor 4.4.4.4 send-community extended
end
```
