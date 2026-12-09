# Solución — VPN IPsec sitio a sitio entre routers Cisco IOS

## Configuración completa

### R1 (`vios-l3` — Sede Central)

```cisco
enable
configure terminal
hostname R1
!
interface GigabitEthernet0/0
 description WAN-LINK
 ip address 198.51.100.1 255.255.255.252
 no shutdown
exit
!
interface GigabitEthernet0/1
 description LAN-HQ
 ip address 10.1.0.1 255.255.255.0
 no shutdown
exit
!
ip route 0.0.0.0 0.0.0.0 198.51.100.2
!
crypto isakmp policy 10
 encr aes 256
 hash sha256
 authentication pre-share
 group 14
 lifetime 86400
exit
!
crypto isakmp key CiscoVpnKey1! address 198.51.100.2
!
crypto ipsec transform-set TS-CORP esp-aes 256 esp-sha256-hmac
 mode tunnel
exit
!
ip access-list extended ACL-VPN
 permit ip 10.1.0.0 0.0.0.255 10.2.0.0 0.0.0.255
exit
!
crypto map CMAP-VPN 10 ipsec-isakmp
 set peer 198.51.100.2
 set transform-set TS-CORP
 set pfs group14
 match address ACL-VPN
exit
!
interface GigabitEthernet0/0
 crypto map CMAP-VPN
exit
end
write memory
```

### R2 (`vios-l3` — Sucursal)

```cisco
enable
configure terminal
hostname R2
!
interface GigabitEthernet0/0
 description WAN-LINK
 ip address 198.51.100.2 255.255.255.252
 no shutdown
exit
!
interface GigabitEthernet0/1
 description LAN-BR
 ip address 10.2.0.1 255.255.255.0
 no shutdown
exit
!
ip route 0.0.0.0 0.0.0.0 198.51.100.1
!
crypto isakmp policy 10
 encr aes 256
 hash sha256
 authentication pre-share
 group 14
 lifetime 86400
exit
!
crypto isakmp key CiscoVpnKey1! address 198.51.100.1
!
crypto ipsec transform-set TS-CORP esp-aes 256 esp-sha256-hmac
 mode tunnel
exit
!
ip access-list extended ACL-VPN
 permit ip 10.2.0.0 0.0.0.255 10.1.0.0 0.0.0.255
exit
!
crypto map CMAP-VPN 10 ipsec-isakmp
 set peer 198.51.100.1
 set transform-set TS-CORP
 set pfs group14
 match address ACL-VPN
exit
!
interface GigabitEthernet0/0
 crypto map CMAP-VPN
exit
end
write memory
```

### PC1 y PC2 (`vpcs`)

```text
! PC1 (Sede Central)
ip 10.1.0.10/24 10.1.0.1

! PC2 (Sucursal)
ip 10.2.0.10/24 10.2.0.1
ping 10.1.0.10
```

## Explicación técnica

El túnel IPsec *Site-to-Site* opera en dos fases simétricas entre `R1` y `R2`. En **Fase 1 (ISAKMP/IKEv1)**, ambos routers acuerdan la política `10` con cifrado `AES-256`, integridad `SHA-256`, grupo Diffie-Hellman `14` (2048 bits) y clave compartida `CiscoVpnKey1!`, protegiendo el canal de control por `UDP/500`. Cuando `PC1` envía un paquete hacia `PC2`, la ruta por defecto lo dirige a `Gi0/0`, donde el `crypto map CMAP-VPN` evalúa la Crypto ACL especular `ACL-VPN`; al coincidir, dispara la **Fase 2**, encapsulando y cifrando el paquete IP original dentro de ESP (`esp-aes 256 esp-sha256-hmac`) con PFS grupo 14.

## Verificación esperada

```text
R1# show crypto isakmp policy
Global IKE policy
Protection suite of priority 10
        encryption algorithm:   AES - Advanced Encryption Standard (256 bit key).
        hash algorithm:         SHA256
        authentication method:  Pre-Shared Key
        Diffie-Hellman group:   #14 (2048 bit)
        lifetime:               86400 seconds, no volume limit

R1# show crypto map
Crypto Map "CMAP-VPN" 10 ipsec-isakmp
        Peer = 198.51.100.2
        Extended IP access list ACL-VPN
            access-list ACL-VPN permit ip 10.1.0.0 0.0.0.255 10.2.0.0 0.0.0.255
        Security association lifetime: 4608000 kilobytes/3600 seconds
        PFS (Y/N): Y
        DH group:  group14
        Transform sets={
                TS-CORP:  { esp-256-aes esp-sha256-hmac } ,
        }
        Interfaces using crypto map CMAP-VPN:
                GigabitEthernet0/0
```
