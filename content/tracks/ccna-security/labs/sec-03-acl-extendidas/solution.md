```cisco
conf t
ip access-list extended FILTRO-WEB
 deny tcp 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255 eq telnet log
 permit tcp 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255 eq www
 permit tcp 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255 eq 443
 permit icmp 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255
interface Gi0/1
 ip access-group FILTRO-WEB in
end
```
