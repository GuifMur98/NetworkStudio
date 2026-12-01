### Escenario CCNP: Espejado de tráfico con SPAN y RSPAN
Implementa los mecanismos avanzados requeridos para **SPAN, RSPAN, monitor session** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
vlan 900
 remote-span
monitor session 1 source interface Gi0/0
monitor session 1 destination remote vlan 900
end
```
