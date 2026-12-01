```cisco
conf t
ipv6 unicast-routing
ipv6 access-list ANTI-DOS-V6
 permit icmp any any nd-ns
 permit icmp any any nd-na
 deny icmp any any router-advertisement
 deny ipv6 host :: any
 permit ipv6 any any
interface Gi0/0
 ipv6 address 2001:DB8:SEC::1/64
 ipv6 traffic-filter ANTI-DOS-V6 in
 no shut
end
```
