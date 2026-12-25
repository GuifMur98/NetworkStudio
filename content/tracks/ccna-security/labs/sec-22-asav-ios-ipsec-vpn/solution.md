# Solución — VPN IPsec Site-to-Site Multi-Vendor: Cisco ASAv ↔ Cisco IOS (vios-l3)

## ASA-HQ (`asav`)

```cisco
interface GigabitEthernet0/0
 nameif outside
 security-level 0
 ip address 203.0.113.2 255.255.255.252
 no shutdown
!
route outside 0.0.0.0 0.0.0.0 203.0.113.1
!
object network OBJ-HQ-LAN
 subnet 10.20.0.0 255.255.255.0
object network OBJ-BRANCH-LAN
 subnet 10.22.0.0 255.255.255.0
!
! NAT Exempt para no traducir tráfico destinado al túnel VPN
nat (inside,outside) source static OBJ-HQ-LAN OBJ-HQ-LAN destination static OBJ-BRANCH-LAN OBJ-BRANCH-LAN no-proxy-arp route-lookup
!
access-list ACL-VPN-BRANCH extended permit ip object OBJ-HQ-LAN object OBJ-BRANCH-LAN
!
crypto ikev1 enable outside
crypto ikev1 policy 10
 authentication pre-share
 encryption aes-256
 hash sha
 group 14
 lifetime 86400
!
crypto ipsec ikev1 transform-set TS-AES256-SHA esp-aes-256 esp-sha-hmac
crypto map CMAP-OUTSIDE 10 match address ACL-VPN-BRANCH
crypto map CMAP-OUTSIDE 10 set peer 198.51.100.2
crypto map CMAP-OUTSIDE 10 set ikev1 transform-set TS-AES256-SHA
crypto map CMAP-OUTSIDE interface outside
!
tunnel-group 198.51.100.2 type ipsec-l2l
tunnel-group 198.51.100.2 ipsec-attributes
 ikev1 pre-shared-key VpnSecreta2026
```

## ISP (`vios-l3`)

```cisco
hostname ISP
interface GigabitEthernet0/0
 ip address 203.0.113.1 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 ip address 198.51.100.1 255.255.255.252
 no shutdown
end
```

## R-BRANCH (`vios-l3`)

```cisco
hostname R-BRANCH
interface Loopback0
 ip address 10.22.0.1 255.255.255.0
interface GigabitEthernet0/0
 ip address 198.51.100.2 255.255.255.252
 no shutdown
!
ip route 0.0.0.0 0.0.0.0 198.51.100.1
!
crypto isakmp policy 10
 encr aes 256
 hash sha
 authentication pre-share
 group 14
crypto isakmp key VpnSecreta2026 address 203.0.113.2
!
crypto ipsec transform-set TS-AES256-SHA esp-aes 256 esp-sha-hmac
 mode tunnel
!
ip access-list extended ACL-VPN-HQ
 permit ip 10.22.0.0 0.0.0.255 10.20.0.0 0.0.0.255
!
crypto map CMAP-WAN 10 ipsec-isakmp
 set peer 203.0.113.2
 set transform-set TS-AES256-SHA
 match address ACL-VPN-HQ
!
interface GigabitEthernet0/0
 crypto map CMAP-WAN
end
```

## Explicación y Verificación

- Ambos extremos coinciden en parámetros IKEv1 (`AES-256`, `SHA`, `DH Group 14`, `PSK VpnSecreta2026`) y selectores espejo (`10.20.0.0/24 <-> 10.22.0.0/24`).
- En `ASA-HQ`: `show crypto ikev1 sa` y `show crypto ipsec sa` validan Fase 1 (`MM_ACTIVE`) y contadores de encapsulación.
- En `R-BRANCH`: `show crypto map` y `show crypto isakmp sa` confirman peer `203.0.113.2` y ACL `10.22.0.0`.
