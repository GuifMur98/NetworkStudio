```cisco
conf t
interface Gi0/0
 nameif outside
 security-level 0
 ip address 203.0.113.2 255.255.255.252
 no shut
interface Gi0/1
 nameif inside
 security-level 100
 ip address 10.10.1.1 255.255.255.0
 no shut
interface Gi0/2
 nameif dmz
 security-level 50
 ip address 172.16.50.1 255.255.255.0
 no shut
object network OBJ-LAN
 subnet 10.10.1.0 255.255.255.0
 nat (inside,outside) dynamic interface
access-list OUT-IN extended permit tcp any host 172.16.50.10 eq www
access-group OUT-IN in interface outside
end
```
