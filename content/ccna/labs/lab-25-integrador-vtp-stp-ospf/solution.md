# Solución — Integrador 2

## DIST-SW1

```text
enable
configure terminal
hostname DIST-SW1
vlan 10
 name RRHH
vlan 20
 name TI
vlan 99
 name Nativa-Gestion
exit
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 99
 no shutdown
exit
spanning-tree mode pvst
spanning-tree vlan 10 priority 4096
spanning-tree vlan 20 priority 8192
end
copy running-config startup-config
```

## DIST-SW2

```text
enable
configure terminal
hostname DIST-SW2
vlan 10
 name RRHH
vlan 20
 name TI
vlan 99
 name Nativa-Gestion
exit
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 99
 no shutdown
exit
spanning-tree mode pvst
spanning-tree vlan 20 priority 4096
spanning-tree vlan 10 priority 8192
end
copy running-config startup-config
```
