# Solución — Spanning Tree Root Bridge

## SW1

```text
enable
configure terminal
hostname SW1
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 no shutdown
exit
spanning-tree mode pvst
spanning-tree vlan 1 priority 4096
end
copy running-config startup-config
```

## SW2

```text
enable
configure terminal
hostname SW2
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 no shutdown
exit
spanning-tree mode pvst
spanning-tree vlan 1 priority 8192
end
copy running-config startup-config
```

## SW3

```text
enable
configure terminal
hostname SW3
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 no shutdown
exit
spanning-tree mode pvst
end
copy running-config startup-config
```
