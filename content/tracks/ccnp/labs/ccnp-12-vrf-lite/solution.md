```cisco
conf t
vrf definition CLI_A
 address-family ipv4
vrf definition CLI_B
 address-family ipv4
interface Gi0/0.10
 encapsulation dot1Q 10
 vrf forwarding CLI_A
 ip address 10.10.1.1 255.255.255.0
end
```
