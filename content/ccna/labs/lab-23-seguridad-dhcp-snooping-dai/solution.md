# Solución — DHCP Snooping y DAI

## SW1

```text
enable
configure terminal
hostname SW1
vlan 10
 name Datos
exit
interface GigabitEthernet0/0
 description Hacia Servidor DHCP / Gateway
 switchport mode trunk
 switchport trunk encapsulation dot1q
 ip dhcp snooping trust
 ip arp inspection trust
 no shutdown
exit
interface range GigabitEthernet0/1 - 2
 description Puertos de Acceso Clientes
 switchport mode access
 switchport access vlan 10
 ip dhcp snooping limit rate 15
 no shutdown
exit
ip dhcp snooping
ip dhcp snooping vlan 10
no ip dhcp snooping information option
ip arp inspection vlan 10
end
copy running-config startup-config
```
