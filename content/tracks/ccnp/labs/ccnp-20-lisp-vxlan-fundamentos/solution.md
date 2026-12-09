# Solución: Arquitectura SD-Access / Overlay: conceptos LISP y VXLAN

## Configuración de R1 (RLOC Overlay Endpoint)
```cisco
configure terminal
hostname LISP-FABRIC-R1
!
interface Loopback0
 description RLOC Overlay Endpoint
 ip address 10.255.0.1 255.255.255.255
!
interface Gi0/0
 ip address 10.20.1.1 255.255.255.252
 no shutdown
!
interface Gi0/1
 ip address 10.20.13.1 255.255.255.252
 no shutdown
!
router ospf 1
 network 10.255.0.1 0.0.0.0 area 0
 network 10.20.1.0 0.0.0.3 area 0
 network 10.20.13.0 0.0.0.3 area 0
end
```

## Configuración de R2 y R3 (Underlay)
```cisco
! --- R2 ---
configure terminal
hostname R2
interface Loopback0
 ip address 10.255.0.2 255.255.255.255
interface Gi0/0
 ip address 10.20.1.2 255.255.255.252
 no shutdown
interface Gi0/1
 ip address 10.20.2.1 255.255.255.252
 no shutdown
router ospf 1
 network 10.255.0.2 0.0.0.0 area 0
 network 10.20.1.0 0.0.0.3 area 0
 network 10.20.2.0 0.0.0.3 area 0
end

! --- R3 ---
configure terminal
hostname R3
interface Loopback0
 ip address 10.255.0.3 255.255.255.255
interface Gi0/0
 ip address 10.20.2.2 255.255.255.252
 no shutdown
interface Gi0/1
 ip address 10.20.13.2 255.255.255.252
 no shutdown
router ospf 1
 network 10.255.0.3 0.0.0.0 area 0
 network 10.20.2.0 0.0.0.3 area 0
 network 10.20.13.0 0.0.0.3 area 0
end
```

## Explicación técnica y verificación
En una arquitectura overlay basada en LISP y VXLAN, el underlay únicamente necesita transportar tráfico IP de forma confiable entre las interfaces `Loopback0` (`/32`) que actúan como Routing Locators (`RLOC`). Al asignar `hostname LISP-FABRIC-R1` y la Loopback `10.255.0.1/32` anunciada en OSPF, `R1` queda preparado como punto de terminación de túneles VXLAN mientras `R2` y `R3` completan la alcanzabilidad underlay. Con `show running-config | include domain|hostname` se verifica el identificador `LISP-FABRIC-R1`.
