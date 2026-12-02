# Solución Completa — Publicación DMZ con Static NAT Port-Forwarding y ACL WAN

```cisco
! EDGE-R1
configure terminal
interface GigabitEthernet0/0
 ip address 203.0.113.2 255.255.255.252
 ip nat outside
 ip access-group ACL_WAN_DMZ in
 no shutdown
interface GigabitEthernet0/1
 ip address 172.16.41.1 255.255.255.0
 ip nat inside
 no shutdown
ip route 0.0.0.0 0.0.0.0 203.0.113.1
ip nat inside source static tcp 172.16.41.10 80 203.0.113.2 80 extendable
ip access-list extended ACL_WAN_DMZ
 permit tcp any host 203.0.113.2 eq www
 permit icmp any any
 deny ip any any
end
```

## Verificación Esperada

- En `EDGE-R1`: `show ip nat translations` (espera: `172.16.41.10:80`, `203.0.113.2:80`)
- En `EDGE-R1`: `show access-lists` (espera: `eq www`)
