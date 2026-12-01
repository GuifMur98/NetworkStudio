```cisco
conf t
interface Tunnel0
 ip address 10.99.99.1 255.255.255.0
 ip nhrp map multicast dynamic
 ip nhrp network-id 99
 tunnel source Gi0/0
 tunnel mode gre multipoint
end
```
