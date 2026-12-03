### R1 (Cisco IOS)
```text
configure terminal
interface GigabitEthernet0/0
 ip address 10.10.20.1 255.255.255.0
 no shutdown
!
username admin privilege 15 secret BackupLocal2026!
aaa new-model
radius server LINUX-RAD
 address ipv4 10.10.20.50 auth-port 1812 acct-port 1813
 key SecretoRadius26
aaa authentication login VTY-AAA group radius local
aaa authorization exec VTY-AAA group radius local
line vty 0 4
 login authentication VTY-AAA
 transport input ssh telnet
end
```
