### Escenario CCNP: BGP Communities, RT Constraints y Route Reflectors en Core SP
Implementa los mecanismos avanzados requeridos para **BGP Communities, send-community both** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
ip bgp-community new-format
route-map MARK-CUST permit 10
 set community 65000:100 additive
router bgp 65000
 neighbor 4.4.4.4 send-community both
end
```
