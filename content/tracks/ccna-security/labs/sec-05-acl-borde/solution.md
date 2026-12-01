```cisco
conf t
ip access-list extended BORDE-INGRESS
 deny ip 10.0.0.0 0.255.255.255 any log
 deny ip 172.16.0.0 0.15.255.255 any log
 deny ip 192.168.0.0 0.0.255.255 any log
 deny ip 127.0.0.0 0.255.255.255 any
 permit ip any any
interface Gi0/0
 ip access-group BORDE-INGRESS in
end
```
