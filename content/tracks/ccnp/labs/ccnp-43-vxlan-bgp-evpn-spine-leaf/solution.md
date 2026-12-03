# Solución — ccnp-43 VXLAN EVPN

```cisco
feature ospf
feature bgp
feature nv overlay
feature vn-segment-vlan-based
nv overlay evpn
vlan 100
 vn-segment 10100
interface nve1
 no shutdown
 host-reachability protocol bgp
 source-interface loopback0
 member vni 10100
  ingress-replication protocol bgp
```
