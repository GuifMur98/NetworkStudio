### Escenario CCNP: MPLS VPN de Capa 3 (L3VPN) con MP-BGP VPNv4
Implementa los mecanismos avanzados requeridos para **MP-BGP VPNv4, RD/RT, MPLS L3VPN** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
vrf definition CUST-A
 rd 65000:100
 route-target export 65000:100
 route-target import 65000:100
 address-family ipv4
router bgp 65000
 neighbor 4.4.4.4 remote-as 65000
 neighbor 4.4.4.4 update-source Loopback0
 address-family vpnv4
  neighbor 4.4.4.4 activate
  neighbor 4.4.4.4 send-community extended
end
```
