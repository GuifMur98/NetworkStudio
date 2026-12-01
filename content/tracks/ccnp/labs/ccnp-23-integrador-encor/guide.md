### Escenario CCNP: Proyecto Integrador ENCOR: BGP + OSPF + QoS + HSRP + VRF
Implementa los mecanismos avanzados requeridos para **ENCOR Capstone** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
vrf definition CORP
 address-family ipv4
router ospf 1
 network 10.0.0.0 0.255.255.255 area 0
end
```
