```cisco
conf t
crypto isakmp policy 10
 encr aes
 authentication pre-share
 group 14
crypto isakmp key GREsec2025 address 0.0.0.0
crypto ipsec transform-set TS-GRE esp-aes esp-sha-hmac
 mode transport
crypto ipsec profile PROF-GRE
 set transform-set TS-GRE
interface Tunnel0
 ip address 172.16.0.1 255.255.255.252
 tunnel source Gi0/0
 tunnel destination 10.1.13.2
 tunnel protection ipsec profile PROF-GRE
end
```
