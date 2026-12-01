### Escenario CCNP: iBGP con Route Reflector y Loopbacks
Implementa los mecanismos avanzados requeridos para **iBGP, Route Reflector, next-hop-self** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
router bgp 65001
 neighbor 1.1.1.1 remote-as 65001
 neighbor 1.1.1.1 update-source Loopback0
 neighbor 1.1.1.1 route-reflector-client
 neighbor 3.3.3.3 remote-as 65001
 neighbor 3.3.3.3 update-source Loopback0
 neighbor 3.3.3.3 route-reflector-client
end
```
