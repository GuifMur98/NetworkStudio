# Solución Completa — DHCPv6 Stateless (SLAAC + RDNSS) + OSPFv3 y RA Guard

```cisco
! R1
configure terminal
ipv6 unicast-routing
ipv6 dhcp pool DNS_V6
 dns-server 2001:4860:4860::8888
 domain-name lab.local
interface GigabitEthernet0/0
 ipv6 address 2001:DB8:12::1/64
 ipv6 ospf 1 area 0
 no shutdown
interface GigabitEthernet0/1
 ipv6 address 2001:DB8:10::1/64
 ipv6 nd other-config-flag
 ipv6 dhcp server DNS_V6
 ipv6 ospf 1 area 0
 no shutdown
ipv6 router ospf 1
 router-id 1.1.1.1
end
```

## Verificación Esperada

- En `R1`: `show ipv6 ospf neighbor` (espera: `FULL`)
- En `R1`: `show ipv6 route ospf` (espera: `2001:DB8:200::/64`)
- En `R1`: `show ipv6 interface GigabitEthernet0/1` (espera: `Other stateful configuration`)
