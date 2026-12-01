# Solución — NTP, SNMP y Syslog

## R1

```text
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 ip address 192.168.1.1 255.255.255.0
 no shutdown
exit
ntp server 192.168.1.100
service timestamps log datetime msec
service timestamps debug datetime msec
logging host 192.168.1.100
logging trap warnings
snmp-server community publicRO RO
snmp-server location DataCenter-Rack1
snmp-server contact admin@networkstudio.local
end
copy running-config startup-config
```

## R2-MGMT

```text
enable
configure terminal
hostname R2-MGMT
interface GigabitEthernet0/0
 ip address 192.168.1.100 255.255.255.0
 no shutdown
exit
ntp master 2
end
copy running-config startup-config
```
