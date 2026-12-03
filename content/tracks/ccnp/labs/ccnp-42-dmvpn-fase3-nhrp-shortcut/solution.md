# Solución — ccnp-42 DMVPN Fase 3

```cisco
! HUB Tunnel0
interface Tunnel0
 ip address 172.16.0.1 255.255.255.0
 no ip redirects
 ip nhrp network-id 30
 ip nhrp map multicast dynamic
 ip nhrp redirect
 tunnel source GigabitEthernet0/0
 tunnel mode gre multipoint
! SPOKE1/2 Tunnel0
 ip nhrp shortcut
 ip nhrp redirect
```
