# Solución — CEF (FIB/Adjacency), PBR con Object Tracking y BGP RTBH

## PE1 (Edge Receptor RTBH, PBR con Tracking y Verificación CEF)

```cisco
enable
configure terminal
hostname PE1
ip cef
ip bgp-community new-format
!
interface Loopback0
 ip address 10.53.0.1 255.255.255.255
!
interface GigabitEthernet0/0
 ip address 10.53.12.1 255.255.255.252
 no shutdown
!
router ospf 1
 router-id 10.53.0.1
 network 10.53.0.1 0.0.0.0 area 0
 network 10.53.12.0 0.0.0.3 area 0
!
! IP SLA + Object Tracking + PBR resiliente
ip sla 10
 icmp-echo 10.53.12.2 source-interface GigabitEthernet0/0
 frequency 5
ip sla schedule 10 life forever start-time now
track 10 ip sla 10 reachability
!
ip access-list extended ACL-PBR-TRAFICO
 permit ip 10.53.0.0 0.0.255.255 any
!
route-map RM-PBR-TRACK permit 10
 match ip address ACL-PBR-TRAFICO
 set ip next-hop verify-availability 10.53.12.2 10 track 10
!
! Infraestructura RTBH hacia Null0
ip route 192.0.2.254 255.255.255.255 Null0
ip community-list standard CL-BLACKHOLE permit 65535:666
!
route-map RM-RTBH-IN permit 10
 match community CL-BLACKHOLE
 set local-preference 500
 set origin igp
 set ip next-hop 192.0.2.254
!
route-map RM-RTBH-IN permit 20
!
router bgp 65000
 bgp router-id 10.53.0.1
 bgp log-neighbor-changes
 neighbor 10.53.0.3 remote-as 65000
 neighbor 10.53.0.3 update-source Loopback0
 !
 address-family ipv4 unicast
  neighbor 10.53.0.3 activate
  neighbor 10.53.0.3 send-community both
  neighbor 10.53.0.3 route-map RM-RTBH-IN in
 exit-address-family
end
write memory
```

## P1 (Router de Tránsito Core)

```cisco
enable
configure terminal
hostname P1
ip cef
interface Loopback0
 ip address 10.53.0.2 255.255.255.255
interface GigabitEthernet0/0
 ip address 10.53.12.2 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 ip address 10.53.23.1 255.255.255.252
 no shutdown
router ospf 1
 router-id 10.53.0.2
 network 10.53.0.2 0.0.0.0 area 0
 network 10.53.12.0 0.0.0.3 area 0
 network 10.53.23.0 0.0.0.3 area 0
end
write memory
```

## PE2 (Trigger RTBH iBGP)

```cisco
enable
configure terminal
hostname PE2
ip cef
ip bgp-community new-format
interface Loopback0
 ip address 10.53.0.3 255.255.255.255
interface Loopback10
 ip address 198.51.100.10 255.255.255.255
interface GigabitEthernet0/0
 ip address 10.53.23.2 255.255.255.252
 no shutdown
router ospf 1
 router-id 10.53.0.3
 network 10.53.0.3 0.0.0.0 area 0
 network 10.53.23.0 0.0.0.3 area 0
!
route-map RM-TAG-BLACKHOLE permit 10
 set community 65535:666
!
router bgp 65000
 bgp router-id 10.53.0.3
 neighbor 10.53.0.1 remote-as 65000
 neighbor 10.53.0.1 update-source Loopback0
 address-family ipv4 unicast
  network 198.51.100.10 mask 255.255.255.255 route-map RM-TAG-BLACKHOLE
  neighbor 10.53.0.1 activate
  neighbor 10.53.0.1 send-community both
 exit-address-family
end
write memory
```

## Explicación de Cumplimiento y Verificación

- `PE1` y `PE2` establecen vecindad iBGP sobre sus Loopbacks alcanzables vía OSPF. Al anunciar `198.51.100.10/32` con la community estándar `65535:666`, `RM-RTBH-IN` en `PE1` reescribe el `NEXT_HOP` hacia `192.0.2.254` (`Null0`), convirtiendo el prefijo en un descarte instantáneo dentro de la FIB CEF.
- Comandos de verificación en `PE1`: `show ip cef 10.53.0.3 255.255.255.255`, `show adjacency detail`, `show ip bgp 198.51.100.10/32`, `show ip cef 198.51.100.10` (debe mostrar `discard`), `show ip route 192.0.2.254` y `show route-map`.
