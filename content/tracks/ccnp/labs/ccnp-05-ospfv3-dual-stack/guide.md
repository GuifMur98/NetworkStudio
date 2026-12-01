### Escenario CCNP: OSPFv3 Address-Family Dual-Stack (IPv4 + IPv6)
Implementa los mecanismos avanzados requeridos para **OSPFv3 AF, Dual-Stack** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
ipv6 unicast-routing
router ospfv3 1
 router-id 1.1.1.1
 address-family ipv6 unicast
 exit-address-family
 address-family ipv4 unicast
 exit-address-family
interface Gi0/0
 ospfv3 1 ipv6 area 0
 ospfv3 1 ipv4 area 0
end
```
