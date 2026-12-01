```cisco
conf t
router ospf 1
 area 10 stub no-summary
 area 20 nssa
 area 0 range 10.10.0.0 255.255.0.0
end
```
