### Escenario CCNP: Segment Routing (SR-MPLS) con IS-IS y Prefix-SID
Implementa los mecanismos avanzados requeridos para **Segment Routing, IS-IS Level-2, Prefix-SID** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
router isis CORE
 net 49.0001.0000.0000.0002.00
 is-type level-2-only
 metric-style wide
 segment-routing mpls
interface Lo0
 ip router isis CORE
end
```
