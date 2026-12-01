# Solución — DHCPv6 Stateful

## R1

```text
enable
configure terminal
hostname R1
ipv6 unicast-routing
ipv6 dhcp pool IPV6_STATEFUL
 address prefix 2001:db8:acad:1::/64
 dns-server 2001:4860:4860::8888
 domain-name cisco.local
exit
interface GigabitEthernet0/0
 description LAN DHCPv6
 ipv6 address 2001:db8:acad:1::1/64
 ipv6 address fe80::1 link-local
 ipv6 dhcp server IPV6_STATEFUL
 ipv6 nd managed-config-flag
 no shutdown
end
copy running-config startup-config
```
