# Solución — VLANs y enlaces troncales 802.1Q

## SW1

```text
enable
configure terminal
hostname SW1
vlan 10
 name Ventas
vlan 20
 name Ingenieria
vlan 99
 name Nativa-Gestion
exit
interface GigabitEthernet0/1
 description PC1 - Ventas
 switchport mode access
 switchport access vlan 10
 switchport nonegotiate
 no shutdown
exit
interface GigabitEthernet0/2
 description PC2 - Ingenieria
 switchport mode access
 switchport access vlan 20
 switchport nonegotiate
 no shutdown
exit
interface GigabitEthernet0/0
 description Trunk a SW2
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,99
 switchport nonegotiate
 no shutdown
end
copy running-config startup-config
```

## SW2

```text
enable
configure terminal
hostname SW2
vlan 10
 name Ventas
vlan 20
 name Ingenieria
vlan 99
 name Nativa-Gestion
exit
interface GigabitEthernet0/1
 description PC3 - Ventas
 switchport mode access
 switchport access vlan 10
 switchport nonegotiate
 no shutdown
exit
interface GigabitEthernet0/2
 description PC4 - Ingenieria
 switchport mode access
 switchport access vlan 20
 switchport nonegotiate
 no shutdown
exit
interface GigabitEthernet0/0
 description Trunk a SW1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,99
 switchport nonegotiate
 no shutdown
end
copy running-config startup-config
```
