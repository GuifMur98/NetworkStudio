```cisco
conf t
vrf definition CORP
 address-family ipv4
router ospf 1
 network 10.0.0.0 0.255.255.255 area 0
end
```
