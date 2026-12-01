# Solución Oficial — Gestión IOS, DNS y SCP

## R1-OPS
```cisco
enable
configure terminal
hostname R1-OPS
ip domain-name ops.local
ip name-server 10.50.0.50
ip host SRV-TFTP 10.50.0.50

interface GigabitEthernet0/0
 ip address 10.50.0.1 255.255.255.0
 no shutdown
 exit

username opsadmin privilege 15 secret Ops#2026
crypto key generate rsa modulus 2048
ip ssh version 2
ip scp server enable
config-register 0x2102

line vty 0 4
 login local
 transport input ssh
 exit
end
write memory
```

## SRV-OPS (Ubuntu Linux)
```bash
sudo ip addr add 10.50.0.50/24 dev eth0
sudo ip link set eth0 up
sudo ip route add default via 10.50.0.1
```
