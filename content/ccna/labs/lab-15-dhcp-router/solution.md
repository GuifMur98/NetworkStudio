# Solución — Servidor DHCP en Router Cisco

## R1

```text
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 ip address 192.168.10.1 255.255.255.0
 no shutdown
exit
ip dhcp excluded-address 192.168.10.1 192.168.10.10
ip dhcp pool LAN_VENTAS
 network 192.168.10.0 255.255.255.0
 default-router 192.168.10.1
 dns-server 8.8.8.8
 domain-name networkstudio.local
 lease 1
end
copy running-config startup-config
```
