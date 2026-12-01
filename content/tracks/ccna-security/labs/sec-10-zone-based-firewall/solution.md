```cisco
conf t
zone security INSIDE
zone security OUTSIDE
class-map type inspect match-any CM-ALLOW
 match protocol tcp
 match protocol udp
 match protocol icmp
policy-map type inspect PM-IN-OUT
 class type inspect CM-ALLOW
  inspect
 class class-default
  drop
zone-pair security IN-TO-OUT source INSIDE destination OUTSIDE
 service-policy type inspect PM-IN-OUT
interface Gi0/1
 ip address 192.168.10.1 255.255.255.0
 zone-member security INSIDE
 no shut
interface Gi0/0
 ip address 203.0.113.1 255.255.255.252
 zone-member security OUTSIDE
 no shut
end
```
