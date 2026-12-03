# Solución — ccnp-46 MPLS TE RSVP

```cisco
mpls traffic-eng tunnels
interface GigabitEthernet0/0
 mpls traffic-eng tunnels
 ip rsvp bandwidth 100000
router ospf 1
 mpls traffic-eng area 0
 mpls traffic-eng router-id Loopback0
```
