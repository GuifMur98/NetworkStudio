# Solución — MP-BGP IPv6 Unicast (Address-Family IPv6) sobre Dual-Stack

## R1-AS100 (`vios-l3`)

```cisco
enable
configure terminal
hostname R1-AS100
ipv6 unicast-routing
!
interface GigabitEthernet0/0
 ipv6 address 2001:DB8:12::1/64
 no shutdown
!
interface Loopback0
 ipv6 address 2001:DB8:100::1/64
!
router bgp 65100
 bgp router-id 1.1.1.1
 no bgp default ipv4-unicast
 neighbor 2001:DB8:12::2 remote-as 65200
 !
 address-family ipv6 unicast
  network 2001:DB8:100::/64
  neighbor 2001:DB8:12::2 activate
 exit-address-family
end
write memory
```

## R2-AS200 (`vios-l3`)

```cisco
enable
configure terminal
hostname R2-AS200
ipv6 unicast-routing
!
interface GigabitEthernet0/0
 ipv6 address 2001:DB8:12::2/64
 no shutdown
!
interface Loopback0
 ipv6 address 2001:DB8:200::1/64
!
router bgp 65200
 bgp router-id 2.2.2.2
 no bgp default ipv4-unicast
 neighbor 2001:DB8:12::1 remote-as 65100
 !
 address-family ipv6 unicast
  network 2001:DB8:200::/64
  neighbor 2001:DB8:12::1 activate
 exit-address-family
end
write memory
```

## Explicación Técnica y Verificación

- **Por qué cumple:** Cada router define explícitamente `bgp router-id` IPv4 (obligatorio al carecer de interfaces IPv4) y deshabilita `bgp default ipv4-unicast` para mantener la sesión limpia exclusivamente bajo `address-family ipv6 unicast`. Al establecer el peering directamente sobre direcciones IPv6 unicast globales (`2001:DB8:12::1` ↔ `2001:DB8:12::2`), el atributo MP_REACH_NLRI transporta un `Next-Hop` IPv6 válido sin requerir reescritura adicional por `route-map`.
- **Verificación operativa:**
  - En `R1-AS100`: `show bgp ipv6 unicast summary` confirma vecindad `2001:DB8:12::2` en estado establecido (`State/PfxRcd = 1`) y `show ipv6 route bgp` muestra `2001:DB8:200::/64` instalada con next-hop `2001:DB8:12::2`.
  - Prueba extremo a extremo: `R1-AS100# ping 2001:DB8:200::1 source Loopback0`.
