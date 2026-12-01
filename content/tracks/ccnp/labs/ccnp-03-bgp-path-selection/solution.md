```cisco
conf t
route-map AS-PREPEND permit 10
 set as-path prepend 65001 65001
router bgp 65001
 neighbor 10.1.13.2 route-map AS-PREPEND out
end
```
