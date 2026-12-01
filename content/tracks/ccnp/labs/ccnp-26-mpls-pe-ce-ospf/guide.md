### Escenario CCNP: Enrutamiento PE-CE con OSPF sobre MPLS L3VPN (Superbackbone)
Implementa los mecanismos avanzados requeridos para **PE-CE OSPF, Sham-Link, Domain-ID** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
router ospf 10 vrf CUST-A
 redistribute bgp 65000 subnets
router bgp 65000
 address-family ipv4 vrf CUST-A
  redistribute ospf 10 match internal external 1 external 2
end
```
