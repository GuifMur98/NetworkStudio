```cisco
conf t
interface Gi0/0
 bfd interval 100 min_rx 100 multiplier 3
router ospf 1
 bfd all-interfaces
end
```
