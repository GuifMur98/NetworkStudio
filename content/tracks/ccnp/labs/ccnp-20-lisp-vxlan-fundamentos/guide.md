### Escenario CCNP: Arquitectura SD-Access / Overlay: conceptos LISP y VXLAN
Implementa los mecanismos avanzados requeridos para **LISP, VXLAN, SD-Access Fabric** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
hostname LISP-FABRIC-R1
interface Lo0
 description RLOC Overlay Endpoint
 ip address 10.255.0.1 255.255.255.255
end
```
