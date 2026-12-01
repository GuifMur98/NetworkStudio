### Escenario CCNP: Núcleo MPLS con LDP y Loopbacks /32 en OSPF
Implementa los mecanismos avanzados requeridos para **MPLS LDP, LFIB, LSR Core** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
mpls ip
mpls label protocol ldp
mpls ldp router-id Loopback0 force
interface Gi0/0
 mpls ip
interface Gi0/1
 mpls ip
end
```
