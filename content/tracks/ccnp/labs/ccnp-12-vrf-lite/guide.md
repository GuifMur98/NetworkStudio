### Escenario CCNP: VRF-lite: segmentación de tablas de enrutamiento L3
Implementa los mecanismos avanzados requeridos para **VRF-lite, Multi-VRF OSPF** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
vrf definition CLI_A
 address-family ipv4
vrf definition CLI_B
 address-family ipv4
interface Gi0/0.10
 encapsulation dot1Q 10
 vrf forwarding CLI_A
 ip address 10.10.1.1 255.255.255.0
end
```
