# Solución — Descubrimiento con CDP y LLDP

## R1

```text
enable
configure terminal
hostname R1
cdp run
lldp run
interface range GigabitEthernet0/0 - 1
 no shutdown
 cdp enable
 lldp transmit
 lldp receive
exit
end
copy running-config startup-config
```

## SW1

```text
enable
configure terminal
hostname SW1
cdp run
lldp run
interface range GigabitEthernet0/0 - 1
 switchport mode trunk
 switchport trunk encapsulation dot1q
 no shutdown
 cdp enable
 lldp transmit
 lldp receive
exit
end
copy running-config startup-config
```

## SW2

```text
enable
configure terminal
hostname SW2
cdp run
lldp run
interface range GigabitEthernet0/0 - 1
 switchport mode trunk
 switchport trunk encapsulation dot1q
 no shutdown
 cdp enable
 lldp transmit
 lldp receive
exit
end
copy running-config startup-config
```
