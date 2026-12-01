### Escenario CCNP: QoS de Operador: Hierarchical QoS (HQoS) y MPLS EXP
Implementa los mecanismos avanzados requeridos para **HQoS, MPLS EXP, Shaping/Policing** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
policy-map CHILD-LLQ
 class class-default
  fair-queue
policy-map PARENT-SHAPE
 class class-default
  shape average 10000000
  service-policy CHILD-LLQ
end
```
