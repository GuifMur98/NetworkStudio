```cisco
conf t
router isis CORE
 net 49.0001.0000.0000.0002.00
 is-type level-2-only
 metric-style wide
 segment-routing mpls
interface Lo0
 ip router isis CORE
end
```
