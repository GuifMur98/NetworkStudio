### Escenario CCNP: Manipulación de atributos BGP (Weight, MED, AS-Path)
Implementa los mecanismos avanzados requeridos para **BGP Best Path, MED, Weight** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
route-map AS-PREPEND permit 10
 set as-path prepend 65001 65001
router bgp 65001
 neighbor 10.1.13.2 route-map AS-PREPEND out
end
```
