# Solución — BGP Dual-ISP: Local Preference, AS-Path Prepend y MED con Route-Maps

```cisco
route-map RM_LP_ISP1 permit 10
 set local-preference 200
route-map RM_PREPEND_ISP2 permit 10
 set as-path prepend 65100 65100 65100
!
router bgp 65100
 network 192.0.2.0 mask 255.255.255.0
 neighbor 203.0.113.1 remote-as 65001
 neighbor 203.0.113.1 route-map RM_LP_ISP1 in
 neighbor 198.51.100.1 remote-as 65002
 neighbor 198.51.100.1 route-map RM_PREPEND_ISP2 out
```

## Verificación

- En `EDGE-R1`: `show ip bgp` (espera: `200`, `65001`)
- En `ISP2`: `show ip bgp` (espera: `65100 65100 65100`)
