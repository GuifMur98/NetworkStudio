# Solución: Data Center Spine-Leaf con Cisco Nexus 9000v y VXLAN EVPN

## Configuración de SPINE1 (IOSv)
```cisco
configure terminal
hostname SPINE1
!
interface Loopback0
 ip address 10.250.0.1 255.255.255.255
!
interface GigabitEthernet0/0
 ip address 10.0.1.1 255.255.255.252
 ip ospf network point-to-point
 no shutdown
!
router ospf 1
 router-id 10.250.0.1
 network 10.250.0.1 0.0.0.0 area 0
 network 10.0.1.0 0.0.0.3 area 0
!
router bgp 65500
 bgp log-neighbor-changes
 neighbor 10.250.0.2 remote-as 65500
 neighbor 10.250.0.2 update-source Loopback0
 !
 address-family l2vpn evpn
  neighbor 10.250.0.2 activate
  neighbor 10.250.0.2 send-community extended
  neighbor 10.250.0.2 route-reflector-client
 exit-address-family
end
```

## Configuración de LEAF1 (NX-OSv 9000)
```cisco
configure terminal
hostname LEAF1
!
feature ospf
feature bgp
feature nv overlay
feature vn-segment-vlan-based
nv overlay evpn
!
vlan 100
 vn-segment 10100
!
interface loopback0
 ip address 10.250.0.2/32
 ip router ospf 1 area 0
!
interface Ethernet1/1
 no switchport
 ip address 10.0.1.2/30
 ip ospf network point-to-point
 ip router ospf 1 area 0
 no shutdown
!
router ospf 1
 router-id 10.250.0.2
!
interface nve1
 no shutdown
 host-reachability protocol bgp
 source-interface loopback0
 member vni 10100
  ingress-replication protocol bgp
!
router bgp 65500
 router-id 10.250.0.2
 neighbor 10.250.0.1 remote-as 65500
  update-source loopback0
  address-family l2vpn evpn
   send-community extended
!
evpn
 vni 10100 l2
  rd auto
  route-target import auto
  route-target export auto
end
```

## Explicación técnica y verificación
El underlay OSPF Área 0 establece conectividad directa entre las Loopbacks `/32` de `SPINE1` (`10.250.0.1`) y `LEAF1` (`10.250.0.2`). Sobre esa base, `LEAF1` habilita las capacidades VXLAN EVPN (`nv overlay evpn`), asocia la `vlan 100` al segmento `vn-segment 10100` y levanta la interfaz `nve1` usando `host-reachability protocol bgp` e `ingress-replication protocol bgp`. La sesión BGP `l2vpn evpn` con `SPINE1` intercambia rutas EVPN extendidas. Con `show nve interface` y `show bgp l2vpn evpn summary` en `LEAF1` se confirma el estado operativo del VTEP y la vecindad EVPN.
