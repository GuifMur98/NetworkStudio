### Escenario CCNP: Redundancia FHRP: HSRPv2 y VRRPv3 con Track de Uplink
Implementa los mecanismos avanzados requeridos para **HSRPv2, VRRP, Object Tracking** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
track 10 interface Gi0/1 line-protocol
interface Gi0/0
 standby version 2
 standby 10 ip 192.168.10.1
 standby 10 priority 120
 standby 10 preempt
 standby 10 track 10 decrement 30
end
```
