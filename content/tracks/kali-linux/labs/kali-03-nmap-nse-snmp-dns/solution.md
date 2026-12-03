### R-TARGET (Remediación SNMPv3)
```text
configure terminal
interface GigabitEthernet0/0
 ip address 10.88.0.1 255.255.255.0
 no shutdown
!
no snmp-server community public
snmp-server group SEC-NMS v3 priv
snmp-server user AUDITOR SEC-NMS v3 auth sha AuthKey2026! priv aes 128 PrivKey2026!
end
```
