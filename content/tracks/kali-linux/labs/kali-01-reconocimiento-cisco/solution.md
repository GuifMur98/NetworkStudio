```cisco
! R1-EDGE (Ejercicio 9 - Mitigación)
conf t
interface Gi0/0
 ip address 192.168.10.1 255.255.255.0
 no shut
interface Gi0/1
 ip address 172.16.50.1 255.255.255.0
 no shut
ip access-list extended DEFENSA-EDGE
 deny tcp any host 172.16.50.10 eq telnet log
 permit tcp any host 172.16.50.10 eq www
 permit tcp any host 172.16.50.10 eq 443
 deny ip any host 172.16.50.10 log
 permit ip any any
interface Gi0/0
 ip access-group DEFENSA-EDGE in
end
```
