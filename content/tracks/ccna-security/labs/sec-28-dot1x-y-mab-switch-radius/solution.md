```text
configure terminal
vlan 10
 name CORP-NAC
!
interface Vlan10
 ip address 10.10.10.2 255.255.255.0
 no shutdown
!
aaa new-model
radius server RAD-CORE
 address ipv4 10.10.10.50 auth-port 1812 acct-port 1813
 key RadiusNAC2026
aaa authentication dot1x default group radius
dot1x system-auth-control
!
interface GigabitEthernet0/0
 switchport mode access
 switchport access vlan 10
!
interface GigabitEthernet0/1
 switchport mode access
 switchport access vlan 10
 authentication port-control auto
 authentication order dot1x mab
 dot1x pae authenticator
 mab
end
```
