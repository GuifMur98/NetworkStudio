```cisco
conf t
class-map match-any CM-VOZ
 match dscp ef
class-map match-any CM-DATOS
 match dscp af21
policy-map PM-WAN-OUT
 class CM-VOZ
  priority percent 20
 class CM-DATOS
  bandwidth percent 40
 class class-default
  fair-queue
interface Gi0/0
 service-policy output PM-WAN-OUT
end
```
