### Escenario CCNP: EIGRP Named Mode y redistribución mutua con OSPF
Implementa los mecanismos avanzados requeridos para **EIGRP Named Mode, Redistribution** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
router eigrp CORP
 address-family ipv4 unicast autonomous-system 100
  network 10.0.0.0 0.255.255.255
  topology base
   redistribute ospf 1 metric 10000 100 255 1 1500
end
```
