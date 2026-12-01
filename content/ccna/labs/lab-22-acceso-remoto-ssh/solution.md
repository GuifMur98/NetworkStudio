# Solución — SSHv2 Seguro

## R1

```text
enable
configure terminal
hostname R1
ip domain-name networkstudio.local
username admin privilege 15 algorithm-type scrypt secret Cisco123!
crypto key generate rsa modulus 2048
ip ssh version 2
ip ssh time-out 60
ip ssh authentication-retries 3
interface GigabitEthernet0/0
 ip address 192.168.1.1 255.255.255.0
 no shutdown
exit
line vty 0 4
 transport input ssh
 login local
 exit
end
copy running-config startup-config
```
