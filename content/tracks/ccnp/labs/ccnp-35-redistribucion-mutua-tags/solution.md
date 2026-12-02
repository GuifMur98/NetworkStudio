# Solución — Redistribución Mutua de 2 Puntos (OSPF ↔ EIGRP) con Route Tags

```cisco
! ASBR1 y ASBR2
route-map TAG_FROM_EIGRP deny 10
 match tag 110
route-map TAG_FROM_EIGRP permit 20
 set tag 90
route-map TAG_FROM_OSPF deny 10
 match tag 90
route-map TAG_FROM_OSPF permit 20
 set tag 110
!
router ospf 1
 redistribute eigrp 100 subnets route-map TAG_FROM_EIGRP
router eigrp 100
 no auto-summary
 redistribute ospf 1 metric 100000 100 255 1 1500 route-map TAG_FROM_OSPF
```

## Verificación

- En `OSPF-CORE`: `show ip route ospf` (espera: `10.20.1.0`)
- En `EIGRP-CORE`: `show ip route eigrp` (espera: `10.10.1.0`)
- En `ASBR1`: `show route-map` (espera: `TAG_FROM_EIGRP`, `TAG_FROM_OSPF`)
