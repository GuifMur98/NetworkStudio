### Escenario CCNP: QoS con MQC: marca en la LAN y prioriza LLQ en la WAN
Implementa los mecanismos avanzados requeridos para **QoS MQC, DSCP EF/AF41, CBWFQ + LLQ** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
class-map match-any CM-VOZ
 match dscp ef
class-map match-any CM-DATOS
 match dscp af21
policy-map PM-WAN-OUT
 class CM-VOZ
  priority percent 20
 class CM-DATOS
  bandwidth percent 40
 class class-default
  fair-queue
interface Gi0/0
 service-policy output PM-WAN-OUT
end
```
