# Solución — Subnetting con VLSM

## R1

```text
enable
configure terminal
hostname R1
enable secret class
interface GigabitEthernet0/0
 description Enlace WAN hacia R2
 ip address 192.168.1.193 255.255.255.252
 no shutdown
 exit
interface GigabitEthernet0/1
 description LAN 1 (100 hosts)
 ip address 192.168.1.1 255.255.255.128
 no shutdown
 exit
ip route 192.168.1.128 255.255.255.192 192.168.1.194
end
copy running-config startup-config
```

## R2

```text
enable
configure terminal
hostname R2
enable secret class
interface GigabitEthernet0/0
 description Enlace WAN hacia R1
 ip address 192.168.1.194 255.255.255.252
 no shutdown
 exit
interface GigabitEthernet0/1
 description LAN 2 (50 hosts)
 ip address 192.168.1.129 255.255.255.192
 no shutdown
 exit
ip route 192.168.1.0 255.255.255.128 192.168.1.193
end
copy running-config startup-config
```

## PC1 y PC2 (VPCS)

```text
PC1> ip 192.168.1.10/25 192.168.1.1
PC2> ip 192.168.1.140/26 192.168.1.129
PC1> ping 192.168.1.140
```
