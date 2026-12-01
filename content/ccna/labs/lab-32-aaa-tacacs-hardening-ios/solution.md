# Solución Oficial — Hardening IOS, AAA y SSHv2

## R1-SEC
```cisco
enable
configure terminal
hostname R1-SEC
ip domain-name lab.local

interface GigabitEthernet0/0
 ip address 10.99.0.1 255.255.255.0
 no shutdown
 exit

service password-encryption
security passwords min-length 8
enable secret C1sc0!Hardening
username netadmin privilege 15 secret NetAdm1n#2026

aaa new-model
tacacs server ISE
 address ipv4 10.99.0.50
 key TacacsKey#2026
 exit
aaa authentication login VTY_LOGIN group tacacs+ local

crypto key generate rsa modulus 2048
ip ssh version 2
ip ssh authentication-retries 3
ip ssh time-out 60
login block-for 120 attempts 3 within 60

no ip http server
no ip http secure-server
no cdp run
banner motd ^ACCESO EXCLUSIVO ADMINISTRADORES^

line vty 0 4
 login authentication VTY_LOGIN
 transport input ssh
 exit
end
write memory
```
