# Solución: VRF-lite: segmentación de tablas de enrutamiento L3

## Configuración de R1
```cisco
configure terminal
hostname R1
!
vrf definition CLI_A
 address-family ipv4
 exit-address-family
!
vrf definition CLI_B
 address-family ipv4
 exit-address-family
!
interface Loopback0
 ip address 10.12.1.1 255.255.255.252
!
interface Gi0/0
 no shutdown
!
interface Gi0/0.10
 encapsulation dot1Q 10
 vrf forwarding CLI_A
 ip address 10.10.1.1 255.255.255.0
!
interface Gi0/0.20
 encapsulation dot1Q 20
 vrf forwarding CLI_B
 ip address 10.20.1.1 255.255.255.0
!
router ospf 10 vrf CLI_A
 network 10.10.1.0 0.0.0.255 area 0
!
router ospf 20 vrf CLI_B
 network 10.20.1.0 0.0.0.255 area 0
end
```

## Configuración de R2 y R3
```cisco
! --- R2 ---
configure terminal
hostname R2
vrf definition CLI_A
 address-family ipv4
 exit-address-family
vrf definition CLI_B
 address-family ipv4
 exit-address-family
interface Loopback0
 ip address 10.12.2.1 255.255.255.252
interface Gi0/0
 no shutdown
interface Gi0/0.10
 encapsulation dot1Q 10
 vrf forwarding CLI_A
 ip address 10.10.1.2 255.255.255.0
interface Gi0/0.20
 encapsulation dot1Q 20
 vrf forwarding CLI_B
 ip address 10.20.1.2 255.255.255.0
router ospf 10 vrf CLI_A
 network 10.10.1.0 0.0.0.255 area 0
router ospf 20 vrf CLI_B
 network 10.20.1.0 0.0.0.255 area 0
end

! --- R3 ---
configure terminal
hostname R3
interface Loopback0
 ip address 10.12.3.1 255.255.255.252
interface Gi0/1
 ip address 10.12.13.2 255.255.255.252
 no shutdown
end
```

## Explicación técnica y verificación
Mediante `vrf definition CLI_A` y `vrf definition CLI_B`, `R1` y `R2` mantienen tablas RIB y FIB completamente aisladas, permitiendo incluso usar prefijos idénticos en clientes distintos sin colisiones. Las subinterfaces `Gi0/0.10` y `Gi0/0.20` separan el tráfico en capa 2 mediante etiquetas 802.1Q y lo inyectan en su respectiva instancia VRF. Cada proceso `router ospf <pid> vrf <nombre>` construye su propia base LSDB y adyacencias independientes. Ejecutando `show vrf` en `R1` se confirman ambas VRF y sus interfaces asociadas.
