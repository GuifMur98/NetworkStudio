# Solución — ACL Extendida

## R1

```text
enable
configure terminal
hostname R1
interface GigabitEthernet0/1
 description LAN Usuarios
 ip address 192.168.1.1 255.255.255.0
 no shutdown
exit
interface GigabitEthernet0/0
 description Red de Servidores
 ip address 172.16.1.1 255.255.255.0
 no shutdown
exit
ip access-list extended FILTRO_SERVIDORES
 remark Permitir trafico Web de la LAN al Servidor
 permit tcp 192.168.1.0 0.0.0.255 host 172.16.1.10 eq www
 permit tcp 192.168.1.0 0.0.0.255 host 172.16.1.10 eq 443
 remark Permitir Ping de administracion solo desde PC1
 permit icmp host 192.168.1.10 host 172.16.1.10
 remark Bloqueo explícito del resto
 deny ip any any log
exit
interface GigabitEthernet0/1
 ip access-group FILTRO_SERVIDORES in
end
copy running-config startup-config
```

## SERVER

```text
enable
configure terminal
hostname SERVER
interface GigabitEthernet0/0
 ip address 172.16.1.10 255.255.255.0
 no shutdown
exit
ip route 0.0.0.0 0.0.0.0 172.16.1.1
end
copy running-config startup-config
```
