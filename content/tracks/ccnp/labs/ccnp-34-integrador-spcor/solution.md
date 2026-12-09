# Solución: Desafío Integrador SPCOR: Núcleo MPLS + L3VPN + SR + BFD

## Configuración de PE1
```cisco
configure terminal
hostname PE1
!
vrf definition SPCOR-CORP
 rd 65000:999
 route-target export 65000:999
 route-target import 65000:999
 !
 address-family ipv4
 exit-address-family
!
mpls ip
mpls label protocol ldp
mpls ldp router-id Loopback0 force
!
interface Loopback0
 ip address 10.34.1.1 255.255.255.255
!
interface Loopback10
 vrf forwarding SPCOR-CORP
 ip address 192.168.1.1 255.255.255.0
!
interface Gi0/0
 ip address 10.34.12.1 255.255.255.252
 mpls ip
 bfd interval 150 min_rx 150 multiplier 3
 no shutdown
!
interface Gi0/1
 ip address 10.34.13.1 255.255.255.252
 mpls ip
 bfd interval 150 min_rx 150 multiplier 3
 no shutdown
!
router ospf 1
 router-id 10.34.1.1
 bfd all-interfaces
 network 10.34.0.0 0.0.255.255 area 0
!
router bgp 65000
 bgp log-neighbor-changes
 neighbor 10.34.4.1 remote-as 65000
 neighbor 10.34.4.1 update-source Loopback0
 !
 address-family vpnv4
  neighbor 10.34.4.1 activate
  neighbor 10.34.4.1 send-community extended
 exit-address-family
 !
 address-family ipv4 vrf SPCOR-CORP
  redistribute connected
 exit-address-family
end
```

## Configuración de P1, P2 y PE2
```cisco
! --- P1 ---
configure terminal
hostname P1
mpls ip
mpls ldp router-id Loopback0 force
interface Loopback0
 ip address 10.34.2.1 255.255.255.255
interface Gi0/0
 ip address 10.34.12.2 255.255.255.252
 mpls ip
 bfd interval 150 min_rx 150 multiplier 3
 no shutdown
interface Gi0/1
 ip address 10.34.24.1 255.255.255.252
 mpls ip
 bfd interval 150 min_rx 150 multiplier 3
 no shutdown
router ospf 1
 router-id 10.34.2.1
 bfd all-interfaces
 network 10.34.0.0 0.0.255.255 area 0
end

! --- P2 ---
configure terminal
hostname P2
mpls ip
mpls ldp router-id Loopback0 force
interface Loopback0
 ip address 10.34.3.1 255.255.255.255
interface Gi0/0
 ip address 10.34.13.2 255.255.255.252
 mpls ip
 bfd interval 150 min_rx 150 multiplier 3
 no shutdown
interface Gi0/1
 ip address 10.34.34.1 255.255.255.252
 mpls ip
 bfd interval 150 min_rx 150 multiplier 3
 no shutdown
router ospf 1
 router-id 10.34.3.1
 bfd all-interfaces
 network 10.34.0.0 0.0.255.255 area 0
end

! --- PE2 ---
configure terminal
hostname PE2
vrf definition SPCOR-CORP
 rd 65000:999
 route-target both 65000:999
 address-family ipv4
 exit-address-family
mpls ip
mpls ldp router-id Loopback0 force
interface Loopback0
 ip address 10.34.4.1 255.255.255.255
interface Loopback10
 vrf forwarding SPCOR-CORP
 ip address 192.168.2.1 255.255.255.0
interface Gi0/0
 ip address 10.34.24.2 255.255.255.252
 mpls ip
 bfd interval 150 min_rx 150 multiplier 3
 no shutdown
interface Gi0/1
 ip address 10.34.34.2 255.255.255.252
 mpls ip
 bfd interval 150 min_rx 150 multiplier 3
 no shutdown
router ospf 1
 router-id 10.34.4.1
 bfd all-interfaces
 network 10.34.0.0 0.0.255.255 area 0
router bgp 65000
 bgp log-neighbor-changes
 neighbor 10.34.1.1 remote-as 65000
 neighbor 10.34.1.1 update-source Loopback0
 address-family vpnv4
  neighbor 10.34.1.1 activate
  neighbor 10.34.1.1 send-community extended
 exit-address-family
 address-family ipv4 vrf SPCOR-CORP
  redistribute connected
 exit-address-family
end
```

## Explicación técnica y verificación
El núcleo SPCOR integra cuatro capas coordinadas: `OSPF` Área 0 con `bfd all-interfaces` asegura conmutación de enlaces en menos de 450 ms (`150 ms x 3`); `MPLS LDP` distribuye etiquetas de transporte entre las Loopbacks `/32` de `PE1` y `PE2`; `MP-BGP VPNv4` intercambia los prefijos de la VRF `SPCOR-CORP` identificados por `rd 65000:999` y `route-target both 65000:999`; y las etiquetas de servicio se apilan sobre las de transporte. Con `show mpls ldp neighbor` y `show vrf` en `PE1` se valida el plano MPLS y la VRF `SPCOR-CORP`.
