# Solución — Enrutamiento Router-on-a-Stick

## SW1

```text
enable
configure terminal
hostname SW1
vlan 10
 name Ventas
vlan 20
 name Soporte
vlan 99
 name Nativa
exit
interface GigabitEthernet0/1
 switchport mode access
 switchport access vlan 10
 no shutdown
exit
interface GigabitEthernet0/2
 switchport mode access
 switchport access vlan 20
 no shutdown
exit
interface GigabitEthernet0/0
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 99
 no shutdown
end
copy running-config startup-config
```

## R1

```text
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 description Trunk hacia SW1
 no ip address
 no shutdown
exit
interface GigabitEthernet0/0.10
 description Gateway VLAN 10 (Ventas)
 encapsulation dot1Q 10
 ip address 192.168.10.1 255.255.255.0
exit
interface GigabitEthernet0/0.20
 description Gateway VLAN 20 (Soporte)
 encapsulation dot1Q 20
 ip address 192.168.20.1 255.255.255.0
exit
interface GigabitEthernet0/0.99
 description VLAN Nativa
 encapsulation dot1Q 99 native
 ip address 192.168.99.1 255.255.255.0
exit
end
copy running-config startup-config
```
