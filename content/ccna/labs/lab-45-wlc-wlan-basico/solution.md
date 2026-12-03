# Solución — Lab 45 (vWLC + Switch + Router-on-a-Stick)

```cisco
! SW1
vlan 10
 name WLAN-CORP
vlan 99
 name WLC-MGMT
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,99
! R1
interface GigabitEthernet0/0
 no shutdown
interface GigabitEthernet0/0.10
 encapsulation dot1Q 10
 ip address 10.10.10.1 255.255.255.0
interface GigabitEthernet0/0.99
 encapsulation dot1Q 99 native
 ip address 10.99.0.1 255.255.255.0
```
