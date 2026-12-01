# Solución Oficial — QoS MQC y LLQ

## R1-QOS
```cisco
enable
configure terminal
hostname R1-QOS
interface GigabitEthernet0/0
 ip address 10.0.12.1 255.255.255.252
 no shutdown
 exit
interface Loopback0
 ip address 192.168.10.1 255.255.255.0
 exit
router ospf 1
 network 10.0.12.0 0.0.0.3 area 0
 network 192.168.10.0 0.0.0.255 area 0
 exit

ip access-list extended ACL-VOZ
 permit udp any any range 16384 32767
 exit
ip access-list extended ACL-WEB
 permit tcp any any eq www
 permit tcp any any eq 443
 exit

class-map match-any CM-VOZ
 match access-group name ACL-VOZ
 exit
class-map match-any CM-WEB
 match access-group name ACL-WEB
 exit

policy-map PM-WAN-OUT
 class CM-VOZ
  priority percent 20
  set dscp ef
  exit
 class CM-WEB
  bandwidth percent 30
  set dscp af21
  exit
 class class-default
  fair-queue
  exit
 exit

interface GigabitEthernet0/0
 service-policy output PM-WAN-OUT
 exit
end
write memory
```

## R2-WAN
```cisco
enable
configure terminal
hostname R2-WAN
interface GigabitEthernet0/0
 ip address 10.0.12.2 255.255.255.252
 no shutdown
 exit
interface Loopback0
 ip address 192.168.20.1 255.255.255.0
 exit
router ospf 1
 network 10.0.12.0 0.0.0.3 area 0
 network 192.168.20.0 0.0.0.255 area 0
 exit
end
write memory
```
