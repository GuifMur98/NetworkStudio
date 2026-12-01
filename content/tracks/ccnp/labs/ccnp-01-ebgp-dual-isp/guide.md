### Escenario CCNP: eBGP con dos proveedores: vecinos y mejor camino
Implementa los mecanismos avanzados requeridos para **eBGP, Local Preference, AS-Path Prepend** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
router bgp 65001
 bgp router-id 1.1.1.1
 neighbor 10.1.12.2 remote-as 65100
 neighbor 10.1.13.2 remote-as 65200
 neighbor 10.1.12.2 route-map PREF-ISP1 in
route-map PREF-ISP1 permit 10
 set local-preference 200
end
```
