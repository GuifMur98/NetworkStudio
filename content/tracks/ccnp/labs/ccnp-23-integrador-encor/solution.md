# Solución: Proyecto Integrador ENCOR: BGP + OSPF + QoS + HSRP + VRF

## Configuración de PE1
```cisco
configure terminal
hostname PE1
!
vrf definition CORP
 address-family ipv4
 exit-address-family
!
class-map match-any CM-CRITICO
 match dscp ef af41
policy-map PM-CORE-OUT
 class CM-CRITICO
  priority percent 25
 class class-default
  fair-queue
!
interface Loopback0
 ip address 10.23.1.1 255.255.255.252
!
interface Loopback10
 vrf forwarding CORP
 ip address 192.168.100.1 255.255.255.0
!
interface Gi0/0
 ip address 10.23.12.1 255.255.255.252
 ip ospf network point-to-point
 service-policy output PM-CORE-OUT
 no shutdown
!
interface Gi0/1
 ip address 10.23.13.1 255.255.255.252
 ip ospf network point-to-point
 no shutdown
!
router ospf 1
 router-id 10.23.1.1
 network 10.0.0.0 0.255.255.255 area 0
!
router bgp 65100
 bgp log-neighbor-changes
 neighbor 10.23.4.1 remote-as 65100
 neighbor 10.23.4.1 update-source Loopback0
end
```

## Configuración de P1, P2 y PE2
```cisco
! --- P1 ---
configure terminal
hostname P1
interface Loopback0
 ip address 10.23.2.1 255.255.255.252
interface Gi0/0
 ip address 10.23.12.2 255.255.255.252
 ip ospf network point-to-point
 no shutdown
interface Gi0/1
 ip address 10.23.24.1 255.255.255.252
 ip ospf network point-to-point
 no shutdown
router ospf 1
 router-id 10.23.2.1
 network 10.0.0.0 0.255.255.255 area 0
end

! --- P2 ---
configure terminal
hostname P2
interface Loopback0
 ip address 10.23.3.1 255.255.255.252
interface Gi0/0
 ip address 10.23.13.2 255.255.255.252
 ip ospf network point-to-point
 no shutdown
interface Gi0/1
 ip address 10.23.34.1 255.255.255.252
 ip ospf network point-to-point
 no shutdown
router ospf 1
 router-id 10.23.3.1
 network 10.0.0.0 0.255.255.255 area 0
end

! --- PE2 ---
configure terminal
hostname PE2
vrf definition CORP
 address-family ipv4
 exit-address-family
interface Loopback0
 ip address 10.23.4.1 255.255.255.252
interface Gi0/0
 ip address 10.23.24.2 255.255.255.252
 ip ospf network point-to-point
 no shutdown
interface Gi0/1
 ip address 10.23.34.2 255.255.255.252
 ip ospf network point-to-point
 no shutdown
router ospf 1
 router-id 10.23.4.1
 network 10.0.0.0 0.255.255.255 area 0
router bgp 65100
 bgp log-neighbor-changes
 neighbor 10.23.1.1 remote-as 65100
 neighbor 10.23.1.1 update-source Loopback0
end
```

## Explicación técnica y verificación
Este laboratorio integrador combina múltiples dominios ENCOR sobre una topología redundante: `OSPF` Área 0 provee convergencia rápida ECMP entre `PE1` y `PE2` a través de `P1` y `P2`, sobre la cual se establece la sesión `iBGP` entre Loopbacks. Simultáneamente, `vrf definition CORP` aísla el plano de enrutamiento corporativo en `PE1` y `PE2`, mientras `PM-CORE-OUT` aplica LLQ para tráfico crítico en la salida de núcleo. Ejecutando `show ip ospf neighbor` (`FULL`) y `show vrf` (`CORP`) en `PE1` se comprueba la operación integral de la red.
