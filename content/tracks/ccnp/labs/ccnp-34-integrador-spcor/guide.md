### Escenario CCNP: Desafío Integrador SPCOR: Núcleo MPLS + L3VPN + SR + BFD
Implementa los mecanismos avanzados requeridos para **SPCOR Capstone** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
vrf definition SPCOR-CORP
 rd 65000:999
 route-target both 65000:999
 address-family ipv4
mpls ip
interface Gi0/0
 mpls ip
 bfd interval 150 min_rx 150 multiplier 3
end
```
