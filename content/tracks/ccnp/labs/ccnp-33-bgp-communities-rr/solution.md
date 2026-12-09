# Solución: BGP Communities, RT Constraints y Route Reflectors en Core SP

## Configuración de PE1
```cisco
configure terminal
hostname PE1
!
ip bgp-community new-format
!
route-map MARK-CUST permit 10
 set community 65000:100 additive
!
interface Loopback0
 ip address 10.33.1.1 255.255.255.252
interface Loopback100
 ip address 172.33.1.1 255.255.255.0
!
interface Gi0/0
 ip address 10.33.12.1 255.255.255.252
 no shutdown
interface Gi0/1
 ip address 10.33.13.1 255.255.255.252
 no shutdown
!
router ospf 1
 network 10.33.0.0 0.0.255.255 area 0
!
router bgp 65000
 bgp log-neighbor-changes
 network 172.33.1.0 mask 255.255.255.0 route-map MARK-CUST
 neighbor 10.33.2.1 remote-as 65000
 neighbor 10.33.2.1 update-source Loopback0
 neighbor 10.33.2.1 send-community both
 neighbor 4.4.4.4 remote-as 65000
 neighbor 4.4.4.4 update-source Loopback0
 neighbor 4.4.4.4 send-community both
end
```

## Configuración de P1 (Route Reflector), P2 y PE2
```cisco
! --- P1 (Route Reflector) ---
configure terminal
hostname P1
ip bgp-community new-format
interface Loopback0
 ip address 10.33.2.1 255.255.255.252
interface Gi0/0
 ip address 10.33.12.2 255.255.255.252
 no shutdown
interface Gi0/1
 ip address 10.33.24.1 255.255.255.252
 no shutdown
router ospf 1
 network 10.33.0.0 0.0.255.255 area 0
router bgp 65000
 bgp log-neighbor-changes
 neighbor 10.33.1.1 remote-as 65000
 neighbor 10.33.1.1 update-source Loopback0
 neighbor 10.33.1.1 route-reflector-client
 neighbor 10.33.1.1 send-community both
 neighbor 4.4.4.4 remote-as 65000
 neighbor 4.4.4.4 update-source Loopback0
 neighbor 4.4.4.4 route-reflector-client
 neighbor 4.4.4.4 send-community both
end

! --- P2 ---
configure terminal
hostname P2
interface Loopback0
 ip address 10.33.3.1 255.255.255.252
interface Gi0/0
 ip address 10.33.13.2 255.255.255.252
 no shutdown
interface Gi0/1
 ip address 10.33.34.1 255.255.255.252
 no shutdown
router ospf 1
 network 10.33.0.0 0.0.255.255 area 0
end

! --- PE2 ---
configure terminal
hostname PE2
ip bgp-community new-format
interface Loopback0
 ip address 4.4.4.4 255.255.255.255
interface Gi0/0
 ip address 10.33.24.2 255.255.255.252
 no shutdown
interface Gi0/1
 ip address 10.33.34.2 255.255.255.252
 no shutdown
router ospf 1
 network 10.33.0.0 0.0.255.255 area 0
 network 4.4.4.4 0.0.0.0 area 0
router bgp 65000
 bgp log-neighbor-changes
 neighbor 10.33.2.1 remote-as 65000
 neighbor 10.33.2.1 update-source Loopback0
 neighbor 10.33.2.1 send-community both
 neighbor 10.33.1.1 remote-as 65000
 neighbor 10.33.1.1 update-source Loopback0
 neighbor 10.33.1.1 send-community both
end
```

## Explicación técnica y verificación
Al habilitar `ip bgp-community new-format` en el AS 65000, las comunidades se representan de forma legible como `65000:100`. El `route-map MARK-CUST` etiqueta el prefijo inyectado en `PE1` sin sobrescribir etiquetas existentes (`additive`), y `send-community both` asegura que tanto `P1` (Route Reflector) como `PE2` conserven las comunidades estándar y extendidas. Con `show running-config | section router bgp` en `PE1` se valida la presencia de `send-community`.
