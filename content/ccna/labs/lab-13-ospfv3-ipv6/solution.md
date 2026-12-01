# Solución — OSPFv3 para IPv6

## R1

```text
enable
configure terminal
hostname R1
ipv6 unicast-routing
interface GigabitEthernet0/0
 ipv6 address 2001:db8:acad:12::1/64
 ipv6 address fe80::1 link-local
 ipv6 ospf 1 area 0
 no shutdown
exit
interface Loopback0
 ipv6 address 2001:db8:acad:1::1/64
 ipv6 address fe80::1 link-local
 ipv6 ospf 1 area 0
 no shutdown
exit
ipv6 router ospf 1
 router-id 1.1.1.1
 passive-interface Loopback0
end
copy running-config startup-config
```

## R2

```text
enable
configure terminal
hostname R2
ipv6 unicast-routing
interface GigabitEthernet0/0
 ipv6 address 2001:db8:acad:12::2/64
 ipv6 address fe80::2 link-local
 ipv6 ospf 1 area 0
 no shutdown
exit
interface Loopback0
 ipv6 address 2001:db8:acad:2::1/64
 ipv6 address fe80::2 link-local
 ipv6 ospf 1 area 0
 no shutdown
exit
ipv6 router ospf 1
 router-id 2.2.2.2
 passive-interface Loopback0
end
copy running-config startup-config
```
