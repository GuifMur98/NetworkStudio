```cisco
conf t
router bgp 65001
 bgp router-id 1.1.1.1
 neighbor 10.1.12.2 remote-as 65100
 neighbor 10.1.13.2 remote-as 65200
 neighbor 10.1.12.2 route-map PREF-ISP1 in
route-map PREF-ISP1 permit 10
 set local-preference 200
end
```
