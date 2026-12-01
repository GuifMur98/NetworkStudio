### Escenario CCNP: EtherChannel LACP: load-balancing y fast-rate
Implementa los mecanismos avanzados requeridos para **LACP, Load Balancing, port-channel** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
port-channel load-balance src-dst-ip
interface range Gi0/0 - 1
 channel-group 1 mode active
 lacp rate fast
end
```
