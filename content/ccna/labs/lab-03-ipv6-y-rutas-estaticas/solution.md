# Solución — Direccionamiento IPv6 y rutas estáticas

## R1

```text
enable
configure terminal
hostname R1
ipv6 unicast-routing
interface GigabitEthernet0/0
 description Enlace WAN hacia R2
 ipv6 address 2001:db8:acad:12::1/64
 ipv6 address fe80::1 link-local
 no shutdown
 exit
interface GigabitEthernet0/1
 description LAN 1
 ipv6 address 2001:db8:acad:1::1/64
 ipv6 address fe80::1 link-local
 no shutdown
 exit
ipv6 route 2001:db8:acad:2::/64 2001:db8:acad:12::2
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
 description Enlace WAN hacia R1
 ipv6 address 2001:db8:acad:12::2/64
 ipv6 address fe80::2 link-local
 no shutdown
 exit
interface GigabitEthernet0/1
 description LAN 2
 ipv6 address 2001:db8:acad:2::1/64
 ipv6 address fe80::2 link-local
 no shutdown
 exit
ipv6 route 2001:db8:acad:1::/64 2001:db8:acad:12::1
end
copy running-config startup-config
```
