# Solución — Port Security

## SW1

```text
enable
configure terminal
hostname SW1
interface GigabitEthernet0/1
 switchport mode access
 switchport access vlan 1
 switchport port-security
 switchport port-security maximum 1
 switchport port-security mac-address sticky
 switchport port-security violation restrict
 no shutdown
end
copy running-config startup-config
```
