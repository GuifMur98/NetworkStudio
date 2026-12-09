# Solución: DMVPN con mGRE y protocolo NHRP

## Configuración de R2 (Hub / NHS)
```cisco
configure terminal
hostname R2
!
interface Loopback0
 ip address 10.14.2.1 255.255.255.252
!
interface Gi0/0
 ip address 10.14.12.2 255.255.255.252
 no shutdown
!
interface Gi0/1
 ip address 10.14.23.2 255.255.255.252
 no shutdown
!
interface Tunnel0
 ip address 10.99.99.1 255.255.255.0
 ip nhrp map multicast dynamic
 ip nhrp network-id 99
 tunnel source Gi0/0
 tunnel mode gre multipoint
end
```

## Configuración de R1 y R3 (Spokes)
```cisco
! --- R1 (Spoke 1) ---
configure terminal
hostname R1
interface Loopback0
 ip address 10.14.1.1 255.255.255.252
interface Gi0/0
 ip address 10.14.12.1 255.255.255.252
 no shutdown
interface Tunnel0
 ip address 10.99.99.11 255.255.255.0
 ip nhrp map 10.99.99.1 10.14.12.2
 ip nhrp map multicast 10.14.12.2
 ip nhrp nhs 10.99.99.1
 ip nhrp network-id 99
 tunnel source Gi0/0
 tunnel destination 10.14.12.2
end

! --- R3 (Spoke 2) ---
configure terminal
hostname R3
interface Loopback0
 ip address 10.14.3.1 255.255.255.252
interface Gi0/0
 ip address 10.14.23.1 255.255.255.252
 no shutdown
interface Tunnel0
 ip address 10.99.99.13 255.255.255.0
 ip nhrp map 10.99.99.1 10.14.12.2
 ip nhrp map multicast 10.14.12.2
 ip nhrp nhs 10.99.99.1
 ip nhrp network-id 99
 tunnel source Gi0/0
 tunnel destination 10.14.12.2
end
```

## Explicación técnica y verificación
El Hub `R2` utiliza `tunnel mode gre multipoint` en `Tunnel0` junto con `ip nhrp map multicast dynamic` e `ip nhrp network-id 99` para aceptar registros de múltiples Spokes sobre una única interfaz lógica. Cada Spoke (`R1` y `R3`) apunta al Next Hop Server (`10.99.99.1`) y resuelve su dirección física NBMA mediante `ip nhrp map`, enviando solicitudes de registro NHRP al iniciar el túnel. Con `show dmvpn` y `show ip nhrp` en `R2`, se verifica que `Tunnel0` mantiene las entradas dinámicas de los Spokes en estado operativo.
