### Escenario CCNP: Control Plane Policing (CoPP) contra saturación CPU
Implementa los mecanismos avanzados requeridos para **CoPP, control-plane, police rate** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
ip access-list extended ACL-ROUTING
 permit ospf any any
 permit tcp any any eq bgp
class-map CM-ROUTING
 match access-group name ACL-ROUTING
policy-map PM-COPP
 class CM-ROUTING
  police 500000 conform-action transmit exceed-action transmit
control-plane
 service-policy input PM-COPP
end
```
