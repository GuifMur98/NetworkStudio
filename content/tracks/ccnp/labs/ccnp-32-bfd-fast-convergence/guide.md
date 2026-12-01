### Escenario CCNP: BFD (Bidirectional Forwarding Detection) para BGP/OSPF
Implementa los mecanismos avanzados requeridos para **BFD, Sub-second Failover** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
interface Gi0/0
 bfd interval 100 min_rx 100 multiplier 3
router ospf 1
 bfd all-interfaces
end
```
