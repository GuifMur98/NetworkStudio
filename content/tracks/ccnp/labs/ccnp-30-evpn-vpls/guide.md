### Escenario CCNP: Servicios L2VPN de Operador: VPLS y EVPN
Implementa los mecanismos avanzados requeridos para **L2VPN, EVPN, Pseudowire** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
l2vpn vfi context VPLS-CORP
 vpn id 100
 member 4.4.4.4 encapsulation mpls
end
```
