# Solución — DHCP Relay Agent

## R1-RELAY

```text
enable
configure terminal
hostname R1-RELAY
interface GigabitEthernet0/0
 description WAN a Servidor DHCP
 ip address 10.0.12.1 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/1
 description LAN Clientes
 ip address 192.168.20.1 255.255.255.0
 ip helper-address 10.0.12.2
 no shutdown
end
copy running-config startup-config
```

## R2-SERVER

```text
enable
configure terminal
hostname R2-SERVER
interface GigabitEthernet0/0
 description WAN a Router Relay
 ip address 10.0.12.2 255.255.255.252
 no shutdown
exit
ip route 192.168.20.0 255.255.255.0 10.0.12.1
ip dhcp excluded-address 192.168.20.1 192.168.20.10
ip dhcp pool REMOTE_LAN
 network 192.168.20.0 255.255.255.0
 default-router 192.168.20.1
 dns-server 8.8.8.8
end
copy running-config startup-config
```
