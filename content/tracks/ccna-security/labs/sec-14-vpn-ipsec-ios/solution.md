```cisco
! En R1
conf t
crypto isakmp policy 10
 encr aes 256
 hash sha256
 authentication pre-share
 group 14
crypto isakmp key CiscoVpnKey1! address 198.51.100.2
crypto ipsec transform-set TS-CORP esp-aes 256 esp-sha256-hmac
 mode tunnel
ip access-list extended ACL-VPN
 permit ip 10.1.0.0 0.0.0.255 10.2.0.0 0.0.0.255
crypto map CMAP-VPN 10 ipsec-isakmp
 set peer 198.51.100.2
 set transform-set TS-CORP
 match address ACL-VPN
interface Gi0/0
 crypto map CMAP-VPN
end
```
