# Solución — Lab 46 (IPv6 First-Hop Security)

```cisco
! R1
ipv6 unicast-routing
interface GigabitEthernet0/0
 ipv6 address 2001:DB8:10::1/64
 no shutdown
! SW1
ipv6 nd raguard policy HOST-ROLE
 device-role host
ipv6 nd raguard policy ROUTER-ROLE
 device-role router
interface GigabitEthernet0/0
 ipv6 nd raguard attach-policy ROUTER-ROLE
interface GigabitEthernet0/1
 ipv6 nd raguard attach-policy HOST-ROLE
```
