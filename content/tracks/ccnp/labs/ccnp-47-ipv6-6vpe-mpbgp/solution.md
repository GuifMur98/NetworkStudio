# Solución: Servicio Dual-Stack IPv6 VPN sobre Core IPv4 MPLS (6VPE)

## Configuración de PE1
```cisco
configure terminal
hostname PE1
!
ipv6 unicast-routing
!
vrf definition CUST-V6
 rd 65000:6
 !
 address-family ipv6
  route-target export 65000:6
  route-target import 65000:6
 exit-address-family
!
mpls ip
mpls ldp router-id Loopback0 force
!
interface Loopback0
 ip address 10.0.0.1 255.255.255.255
!
interface Loopback6
 vrf forwarding CUST-V6
 ipv6 address 2001:DB8:1::1/64
!
interface GigabitEthernet0/0
 ip address 10.12.0.1 255.255.255.252
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.0.0.1
 network 10.0.0.1 0.0.0.0 area 0
 network 10.12.0.0 0.0.0.3 area 0
!
router bgp 65000
 bgp log-neighbor-changes
 neighbor 10.0.0.3 remote-as 65000
 neighbor 10.0.0.3 update-source Loopback0
 !
 address-family vpnv6
  neighbor 10.0.0.3 activate
  neighbor 10.0.0.3 send-community extended
 exit-address-family
 !
 address-family ipv6 vrf CUST-V6
  redistribute connected
 exit-address-family
end
```

## Configuración de P1 y PE2
```cisco
! --- P1 (Core IPv4/MPLS únicamente) ---
configure terminal
hostname P1
mpls ip
mpls ldp router-id Loopback0 force
interface Loopback0
 ip address 10.0.0.2 255.255.255.255
interface GigabitEthernet0/0
 ip address 10.12.0.2 255.255.255.252
 mpls ip
 no shutdown
interface GigabitEthernet0/1
 ip address 10.23.0.1 255.255.255.252
 mpls ip
 no shutdown
router ospf 1
 router-id 10.0.0.2
 network 10.0.0.2 0.0.0.0 area 0
 network 10.12.0.0 0.0.0.3 area 0
 network 10.23.0.0 0.0.0.3 area 0
end

! --- PE2 ---
configure terminal
hostname PE2
ipv6 unicast-routing
vrf definition CUST-V6
 rd 65000:6
 address-family ipv6
  route-target export 65000:6
  route-target import 65000:6
 exit-address-family
mpls ip
mpls ldp router-id Loopback0 force
interface Loopback0
 ip address 10.0.0.3 255.255.255.255
interface Loopback6
 vrf forwarding CUST-V6
 ipv6 address 2001:DB8:2::1/64
interface GigabitEthernet0/0
 ip address 10.23.0.2 255.255.255.252
 mpls ip
 no shutdown
router ospf 1
 router-id 10.0.0.3
 network 10.0.0.3 0.0.0.0 area 0
 network 10.23.0.0 0.0.0.3 area 0
router bgp 65000
 bgp log-neighbor-changes
 neighbor 10.0.0.1 remote-as 65000
 neighbor 10.0.0.1 update-source Loopback0
 address-family vpnv6
  neighbor 10.0.0.1 activate
  neighbor 10.0.0.1 send-community extended
 exit-address-family
 address-family ipv6 vrf CUST-V6
  redistribute connected
 exit-address-family
end
```

## Explicación técnica y verificación
Con `6VPE`, el núcleo `PE1–P1–PE2` opera exclusivamente sobre OSPF IPv4 y MPLS LDP para distribuir etiquetas de transporte entre `10.0.0.1` y `10.0.0.3`. En `PE1` y `PE2`, la VRF `CUST-V6` habilita `address-family ipv6` con `rd 65000:6` y `route-target 65000:6`, mientras MP-BGP bajo `address-family vpnv6` intercambia los prefijos `2001:DB8:1::/64` y `2001:DB8:2::/64` usando Next-Hop IPv4-mapped IPv6 (`::FFFF:10.0.0.x`). Con `show bgp vpnv6 unicast all summary` y `show mpls ldp neighbor` en `PE1` se valida la sesión y el transporte MPLS.
