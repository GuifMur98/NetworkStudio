### R-LAN
```text
configure terminal
hostname R-LAN
ip domain name audit.local
crypto key generate rsa modulus 2048
ip ssh version 2
no cdp run
interface GigabitEthernet0/0
 ip address 10.77.0.2 255.255.255.0
 no shutdown
!
line vty 0 4
 transport input ssh
 login local
end
```
### FGT1
```text
config system interface
    edit "port1"
        set ip 10.77.0.1 255.255.255.0
        set allowaccess ping https ssh
    next
end
```
### SW-CORE
```text
configure terminal
ip dhcp snooping
ip arp inspection vlan 1
interface GigabitEthernet0/0
 ip dhcp snooping trust
 ip arp inspection trust
end
```
