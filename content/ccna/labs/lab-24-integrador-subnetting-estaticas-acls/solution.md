# Solución — Integrador 1

## HQ-R1

```text
enable
configure terminal
hostname HQ-R1
interface GigabitEthernet0/0
 ip address 10.0.0.1 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/1
 ip address 172.16.10.1 255.255.255.0
 no shutdown
exit
ip route 172.16.20.0 255.255.255.0 10.0.0.2
end
copy running-config startup-config
```

## BRANCH-R2

```text
enable
configure terminal
hostname BRANCH-R2
interface GigabitEthernet0/0
 ip address 10.0.0.2 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/1
 ip address 172.16.20.1 255.255.255.0
 ip access-group PROTEGER_DMZ out
 no shutdown
exit
ip route 172.16.10.0 255.255.255.0 10.0.0.1
ip access-list extended PROTEGER_DMZ
 permit tcp host 172.16.10.10 host 172.16.20.100 eq 22
 permit tcp host 172.16.10.10 host 172.16.20.100 eq 80
 permit icmp host 172.16.10.10 host 172.16.20.100
 deny ip any any log
end
copy running-config startup-config
```
