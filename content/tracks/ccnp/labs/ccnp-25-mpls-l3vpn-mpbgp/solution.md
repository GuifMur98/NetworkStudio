# Solución — MPLS VPN de Capa 3 (L3VPN) con MP-BGP VPNv4

## Configuración completa por dispositivo

### PE1

```cisco
configure terminal
hostname PE1
ip cef
mpls ip
mpls label protocol ldp
mpls ldp router-id Loopback0 force
!
vrf definition CUST-A
 rd 65000:100
 route-target export 65000:100
 route-target import 65000:100
 !
 address-family ipv4
 exit-address-family
!
interface Loopback0
 ip address 10.25.0.1 255.255.255.255
!
interface Loopback10
 vrf forwarding CUST-A
 ip address 172.16.1.1 255.255.255.0
!
interface GigabitEthernet0/0
 description Hacia P1 Gi0/0
 ip address 10.25.1.1 255.255.255.252
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia P2 Gi0/0
 ip address 10.25.14.1 255.255.255.252
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.25.0.1
 network 10.25.0.1 0.0.0.0 area 0
 network 10.25.1.0 0.0.0.3 area 0
 network 10.25.14.0 0.0.0.3 area 0
!
router bgp 65000
 bgp router-id 10.25.0.1
 bgp log-neighbor-changes
 no bgp default ipv4-unicast
 neighbor 10.25.0.4 remote-as 65000
 neighbor 10.25.0.4 update-source Loopback0
 !
 address-family vpnv4
  neighbor 10.25.0.4 activate
  neighbor 10.25.0.4 send-community extended
 exit-address-family
 !
 address-family ipv4 vrf CUST-A
  redistribute connected
 exit-address-family
end
```

### P1

```cisco
configure terminal
hostname P1
ip cef
mpls ip
mpls label protocol ldp
mpls ldp router-id Loopback0 force
!
interface Loopback0
 ip address 10.25.0.2 255.255.255.255
!
interface GigabitEthernet0/0
 description Hacia PE1 Gi0/0
 ip address 10.25.1.2 255.255.255.252
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia PE2 Gi0/0
 ip address 10.25.2.1 255.255.255.252
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.25.0.2
 network 10.25.0.2 0.0.0.0 area 0
 network 10.25.1.0 0.0.0.3 area 0
 network 10.25.2.0 0.0.0.3 area 0
end
```

### P2

```cisco
configure terminal
hostname P2
ip cef
mpls ip
mpls label protocol ldp
mpls ldp router-id Loopback0 force
!
interface Loopback0
 ip address 10.25.0.3 255.255.255.255
!
interface GigabitEthernet0/0
 description Hacia PE1 Gi0/1
 ip address 10.25.14.2 255.255.255.252
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia PE2 Gi0/1
 ip address 10.25.3.1 255.255.255.252
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.25.0.3
 network 10.25.0.3 0.0.0.0 area 0
 network 10.25.14.0 0.0.0.3 area 0
 network 10.25.3.0 0.0.0.3 area 0
end
```

### PE2

```cisco
configure terminal
hostname PE2
ip cef
mpls ip
mpls label protocol ldp
mpls ldp router-id Loopback0 force
!
vrf definition CUST-A
 rd 65000:100
 route-target export 65000:100
 route-target import 65000:100
 !
 address-family ipv4
 exit-address-family
!
interface Loopback0
 ip address 10.25.0.4 255.255.255.255
!
interface Loopback1
 description Prefijo referencia lab
 ip address 10.25.4.1 255.255.255.252
!
interface Loopback10
 vrf forwarding CUST-A
 ip address 172.16.2.1 255.255.255.0
!
interface GigabitEthernet0/0
 description Hacia P1 Gi0/1
 ip address 10.25.2.2 255.255.255.252
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia P2 Gi0/1
 ip address 10.25.3.2 255.255.255.252
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.25.0.4
 network 10.25.0.4 0.0.0.0 area 0
 network 10.25.2.0 0.0.0.3 area 0
 network 10.25.3.0 0.0.0.3 area 0
 network 10.25.4.0 0.0.0.3 area 0
!
router bgp 65000
 bgp router-id 10.25.0.4
 bgp log-neighbor-changes
 no bgp default ipv4-unicast
 neighbor 10.25.0.1 remote-as 65000
 neighbor 10.25.0.1 update-source Loopback0
 !
 address-family vpnv4
  neighbor 10.25.0.1 activate
  neighbor 10.25.0.1 send-community extended
 exit-address-family
 !
 address-family ipv4 vrf CUST-A
  redistribute connected
 exit-address-family
end
```

## Explicación técnica

Esta arquitectura implementa el modelo clásico de MPLS L3VPN con separación estricta entre el núcleo de transporte y el borde de servicio. `P1` y `P2` únicamente ejecutan OSPF área 0 y MPLS LDP, conmutando paquetes mediante la etiqueta externa asociada al next-hop BGP (`10.25.0.1/32` o `10.25.0.4/32`) sin mantener tabla VRF ni sesión BGP. En `PE1` y `PE2`, la VRF `CUST-A` aísla las rutas de cliente, les añade el Route Distinguisher `65000:100` para convertirlas en prefijos VPNv4 únicos y adjunta el Route Target `65000:100` mediante comunidades extendidas. La sesión MP-BGP VPNv4 entre `Loopback0` propaga los prefijos junto con la etiqueta VPN interna, permitiendo que `show bgp vpnv4 unicast all summary` muestre la vecindad `10.25.0.4` activa y `show vrf detail` confirme los valores de `RD` y `RT` configurados.

## Verificación esperada

```text
PE1# show bgp vpnv4 unicast all summary
Neighbor        V           AS MsgRcvd MsgSent   TblVer  InQ OutQ Up/Down  State/PfxRcd
10.25.0.4       4        65000      12      12        4    0    0 00:05:10        1

PE1# show vrf detail
VRF CUST-A (VRF Id = 1); default RD 65000:100; default VPNID <not set>
  Interfaces:
    Lo10
  Address family ipv4 unicast (Table ID = 0x1):
    Export VPN route-target communities
      RT:65000:100
    Import VPN route-target communities
      RT:65000:100
```
