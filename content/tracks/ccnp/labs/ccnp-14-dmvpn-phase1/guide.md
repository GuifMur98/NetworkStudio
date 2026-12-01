### Escenario CCNP: DMVPN con mGRE y protocolo NHRP
Implementa los mecanismos avanzados requeridos para **DMVPN, mGRE, NHRP** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
interface Tunnel0
 ip address 10.99.99.1 255.255.255.0
 ip nhrp map multicast dynamic
 ip nhrp network-id 99
 tunnel source Gi0/0
 tunnel mode gre multipoint
end
```
