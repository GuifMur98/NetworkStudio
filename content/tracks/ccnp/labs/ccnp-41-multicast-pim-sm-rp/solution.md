# Solución — ccnp-41 Multicast PIM-SM

```cisco
ip multicast-routing
ip pim rp-address 10.255.0.2
interface GigabitEthernet0/0
 ip pim sparse-mode
! En R2-RP
interface Loopback0
 ip address 10.255.0.2 255.255.255.255
 ip pim sparse-mode
! En R3-RCV
interface GigabitEthernet0/0
 ip igmp join-group 239.1.1.10
```
