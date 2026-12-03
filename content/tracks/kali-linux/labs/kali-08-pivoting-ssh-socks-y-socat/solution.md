### R-BASTION
```text
configure terminal
hostname R-BASTION
ip domain name pivot.local
username auditor privilege 15 secret PivotPass2026!
crypto key generate rsa modulus 2048
interface GigabitEthernet0/0
 ip address 10.88.3.1 255.255.255.0
 no shutdown
interface GigabitEthernet0/1
 ip address 172.16.50.1 255.255.255.0
 no shutdown
line vty 0 4
 login local
 transport input ssh
end
```
Desde **KALI-AUD**: `ssh -N -D 1080 auditor@10.88.3.1` y luego `proxychains4 curl http://172.16.50.10:8080`.
