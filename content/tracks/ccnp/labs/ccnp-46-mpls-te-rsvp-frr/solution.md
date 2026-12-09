# Solución: MPLS Traffic Engineering con RSVP-TE y OSPF Opaque TED

## Configuración de PE1 (Head-End)
```cisco
configure terminal
hostname PE1
!
mpls traffic-eng tunnels
!
interface Loopback0
 ip address 10.0.0.1 255.255.255.255
!
interface GigabitEthernet0/0
 ip address 10.12.0.1 255.255.255.252
 mpls traffic-eng tunnels
 ip rsvp bandwidth 100000
 no shutdown
!
interface Tunnel10
 ip unnumbered Loopback0
 tunnel mode mpls traffic-eng
 tunnel destination 10.0.0.3
 tunnel mpls traffic-eng bandwidth 20000
 tunnel mpls traffic-eng path-option 1 dynamic
!
router ospf 1
 router-id 10.0.0.1
 mpls traffic-eng area 0
 mpls traffic-eng router-id Loopback0
 network 10.0.0.1 0.0.0.0 area 0
 network 10.12.0.0 0.0.0.3 area 0
end
```

## Configuración de P1 y PE2
```cisco
! --- P1 (Midpoint) ---
configure terminal
hostname P1
mpls traffic-eng tunnels
interface Loopback0
 ip address 10.0.0.2 255.255.255.255
interface GigabitEthernet0/0
 ip address 10.12.0.2 255.255.255.252
 mpls traffic-eng tunnels
 ip rsvp bandwidth 100000
 no shutdown
interface GigabitEthernet0/1
 ip address 10.23.0.1 255.255.255.252
 mpls traffic-eng tunnels
 ip rsvp bandwidth 100000
 no shutdown
router ospf 1
 router-id 10.0.0.2
 mpls traffic-eng area 0
 mpls traffic-eng router-id Loopback0
 network 10.0.0.2 0.0.0.0 area 0
 network 10.12.0.0 0.0.0.3 area 0
 network 10.23.0.0 0.0.0.3 area 0
end

! --- PE2 (Tail-End) ---
configure terminal
hostname PE2
mpls traffic-eng tunnels
interface Loopback0
 ip address 10.0.0.3 255.255.255.255
interface GigabitEthernet0/0
 ip address 10.23.0.2 255.255.255.252
 mpls traffic-eng tunnels
 ip rsvp bandwidth 100000
 no shutdown
router ospf 1
 router-id 10.0.0.3
 mpls traffic-eng area 0
 mpls traffic-eng router-id Loopback0
 network 10.0.0.3 0.0.0.0 area 0
 network 10.23.0.0 0.0.0.3 area 0
end
```

## Explicación técnica y verificación
Habilitar `mpls traffic-eng area 0` y `mpls traffic-eng router-id Loopback0` en OSPF permite poblar la base TED con el ancho de banda reservable (`100000 kbps`) publicado por `ip rsvp bandwidth`. En `PE1`, `Tunnel10` ejecuta CSPF de forma dinámica hacia `10.0.0.3` y envía un mensaje RSVP `PATH` reservando `20000 kbps` a través de `P1` hasta `PE2`, que responde con `RESV`. Con `show mpls traffic-eng tunnels brief` en `PE1` y `show ip rsvp reservation` en `P1` se confirma el estado operativo del LSP.
