# Solución Oficial — VPN GRE sobre IPsec Sitio a Sitio

## HQ-R1
```cisco
enable
configure terminal
hostname HQ-R1
interface GigabitEthernet0/0
 ip address 203.0.113.2 255.255.255.252
 no shutdown
 exit
interface Loopback0
 ip address 10.10.1.1 255.255.255.0
 exit
ip route 0.0.0.0 0.0.0.0 203.0.113.1

crypto isakmp policy 10
 encr aes 256
 hash sha
 authentication pre-share
 group 14
 exit
crypto isakmp key C1sc0VpnKey2026 address 198.51.100.2
crypto ipsec transform-set TS_VPN esp-aes 256 esp-sha-hmac
 mode transport
 exit
crypto ipsec profile PROF_VPN
 set transform-set TS_VPN
 exit

interface Tunnel0
 ip address 172.16.0.1 255.255.255.252
 ip mtu 1400
 ip tcp adjust-mss 1360
 tunnel source GigabitEthernet0/0
 tunnel destination 198.51.100.2
 tunnel protection ipsec profile PROF_VPN
 exit

router ospf 1
 router-id 1.1.1.1
 network 172.16.0.0 0.0.0.3 area 0
 network 10.10.1.0 0.0.0.255 area 0
 exit
end
write memory
```

## ISP-WAN
```cisco
enable
configure terminal
hostname ISP-WAN
interface GigabitEthernet0/0
 ip address 203.0.113.1 255.255.255.252
 no shutdown
 exit
interface GigabitEthernet0/1
 ip address 198.51.100.1 255.255.255.252
 no shutdown
 exit
end
write memory
```

## BR-R2
```cisco
enable
configure terminal
hostname BR-R2
interface GigabitEthernet0/0
 ip address 198.51.100.2 255.255.255.252
 no shutdown
 exit
interface Loopback0
 ip address 10.20.1.1 255.255.255.0
 exit
ip route 0.0.0.0 0.0.0.0 198.51.100.1

crypto isakmp policy 10
 encr aes 256
 hash sha
 authentication pre-share
 group 14
 exit
crypto isakmp key C1sc0VpnKey2026 address 203.0.113.2
crypto ipsec transform-set TS_VPN esp-aes 256 esp-sha-hmac
 mode transport
 exit
crypto ipsec profile PROF_VPN
 set transform-set TS_VPN
 exit

interface Tunnel0
 ip address 172.16.0.2 255.255.255.252
 ip mtu 1400
 ip tcp adjust-mss 1360
 tunnel source GigabitEthernet0/0
 tunnel destination 203.0.113.2
 tunnel protection ipsec profile PROF_VPN
 exit

router ospf 1
 router-id 2.2.2.2
 network 172.16.0.0 0.0.0.3 area 0
 network 10.20.1.0 0.0.0.255 area 0
 exit
end
write memory
```
