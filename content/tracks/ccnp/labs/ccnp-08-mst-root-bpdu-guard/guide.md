### Escenario CCNP: MST, Root Guard y BPDU Guard en Capa 2
Implementa los mecanismos avanzados requeridos para **MST 802.1s, Root Guard, BPDU Guard** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
spanning-tree mode mst
spanning-tree mst configuration
 name CORP-MST
 revision 1
 instance 1 vlan 10,20
 instance 2 vlan 30,40
spanning-tree mst 1 priority 4096
interface Gi0/2
 spanning-tree guard root
end
```
