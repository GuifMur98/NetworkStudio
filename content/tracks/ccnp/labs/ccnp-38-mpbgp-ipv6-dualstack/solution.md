# Solución — MP-BGP IPv6 Unicast (Address-Family IPv6) sobre Dual-Stack

```cisco
! R1-AS100
ipv6 unicast-routing
router bgp 65100
 bgp router-id 1.1.1.1
 no bgp default ipv4-unicast
 neighbor 2001:DB8:12::2 remote-as 65200
 address-family ipv6 unicast
  network 2001:DB8:100::/64
  neighbor 2001:DB8:12::2 activate
 exit-address-family
```

## Verificación

- En `R1-AS100`: `show bgp ipv6 unicast summary` (espera: `2001:DB8:12::2`)
- En `R1-AS100`: `show ipv6 route bgp` (espera: `2001:DB8:200::/64`)
