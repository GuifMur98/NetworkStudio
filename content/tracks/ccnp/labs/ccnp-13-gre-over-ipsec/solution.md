# Solución: VRF-lite y GRE sobre IPsec entre sedes

## Configuración de R1
```cisco
configure terminal
hostname R1
!
crypto isakmp policy 10
 encr aes
 hash sha256
 authentication pre-share
 group 14
crypto isakmp key GREsec2025 address 0.0.0.0
!
crypto ipsec transform-set TS-GRE esp-aes esp-sha-hmac
 mode transport
!
crypto ipsec profile PROF-GRE
 set transform-set TS-GRE
!
interface Loopback0
 ip address 10.13.1.1 255.255.255.252
!
interface Gi0/0
 ip address 10.1.13.1 255.255.255.252
 no shutdown
!
interface Tunnel0
 ip address 172.16.0.1 255.255.255.252
 ip mtu 1400
 ip tcp adjust-mss 1360
 tunnel source Gi0/0
 tunnel destination 10.1.13.2
 tunnel protection ipsec profile PROF-GRE
!
router ospf 1
 network 172.16.0.0 0.0.0.3 area 0
 network 10.13.1.0 0.0.0.3 area 0
end
```

## Configuración de R2 y R3
```cisco
! --- R2 ---
configure terminal
hostname R2
interface Loopback0
 ip address 10.13.2.1 255.255.255.252
interface Gi0/0
 ip address 10.1.13.5 255.255.255.252
 no shutdown
end

! --- R3 ---
configure terminal
hostname R3
crypto isakmp policy 10
 encr aes
 hash sha256
 authentication pre-share
 group 14
crypto isakmp key GREsec2025 address 0.0.0.0
!
crypto ipsec transform-set TS-GRE esp-aes esp-sha-hmac
 mode transport
!
crypto ipsec profile PROF-GRE
 set transform-set TS-GRE
!
interface Loopback0
 ip address 10.13.3.1 255.255.255.252
!
interface Gi0/0
 ip address 10.1.13.2 255.255.255.252
 no shutdown
!
interface Tunnel0
 ip address 172.16.0.2 255.255.255.252
 ip mtu 1400
 ip tcp adjust-mss 1360
 tunnel source Gi0/0
 tunnel destination 10.1.13.1
 tunnel protection ipsec profile PROF-GRE
!
router ospf 1
 network 172.16.0.0 0.0.0.3 area 0
 network 10.13.3.0 0.0.0.3 area 0
end
```

## Explicación técnica y verificación
El túnel `Tunnel0` encapsula tráfico IP y multicast OSPF dentro de GRE (`GRE/IP`), permitiendo establecer adyacencias dinámicas entre sedes donde IPsec nativo no soportaría multicast. Al aplicar `tunnel protection ipsec profile PROF-GRE` con `TS-GRE` en `mode transport`, cada paquete GRE queda cifrado extremo a extremo mediante ESP sin duplicar cabeceras IP externas. En `R1`, `show interface Tunnel0` confirma el estado `up/up` con encapsulación `GRE/IP`, y `show crypto ipsec profile` muestra `PROF-GRE` enlazado al transform-set activo.
