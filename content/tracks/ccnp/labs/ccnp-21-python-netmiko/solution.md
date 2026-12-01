```cisco
conf t
ip domain-name auto.lab
crypto key generate rsa modulus 2048
ip ssh version 2
username netauto privilege 15 secret cisco123
line vty 0 4
 login local
 transport input ssh
end
```
