# Solución — EtherChannel con LACP

## SW1

```text
enable
configure terminal
hostname SW1
default interface range GigabitEthernet0/0 - 1
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 channel-group 1 mode active
 no shutdown
exit
interface Port-channel 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 no shutdown
end
copy running-config startup-config
```

## SW2

```text
enable
configure terminal
hostname SW2
default interface range GigabitEthernet0/0 - 1
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 channel-group 1 mode active
 no shutdown
exit
interface Port-channel 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 no shutdown
end
copy running-config startup-config
```
