```cisco
conf t
hostname R1
service password-encryption
ip domain-name sec.local
crypto key generate rsa modulus 2048
ip ssh version 2
username netadmin secret CiscoSec2025!
line vty 0 4
 login local
 transport input ssh
interface Gi0/0
 ip address 10.1.12.1 255.255.255.252
 ip ospf message-digest-key 1 md5 SecOspfKey1
 no shut
router ospf 1
 area 0 authentication message-digest
 network 10.1.12.0 0.0.0.3 area 0
end
```
