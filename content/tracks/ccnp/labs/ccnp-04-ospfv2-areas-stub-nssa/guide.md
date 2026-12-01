### Escenario CCNP: OSPFv2 y OSPFv3: áreas Stub, NSSA, resúmenes y filtros
Implementa los mecanismos avanzados requeridos para **OSPF Areas, Stub/NSSA, area range** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
router ospf 1
 area 10 stub no-summary
 area 20 nssa
 area 0 range 10.10.0.0 255.255.0.0
end
```
