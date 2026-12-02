# Solución — Cisco ASAv Firewall: Object-Groups, Dynamic PAT y ACLs DMZ

```cisco
! ASA1
enable
configure terminal
interface GigabitEthernet0/0
 nameif outside
 security-level 0
 ip address 203.0.113.2 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 nameif inside
 security-level 100
 ip address 192.168.21.1 255.255.255.0
 no shutdown
route outside 0.0.0.0 0.0.0.0 203.0.113.1
object network OBJ_LAN
 subnet 192.168.21.0 255.255.255.0
 nat (inside,outside) dynamic interface
policy-map global_policy
 class inspection_default
  inspect icmp
end
```

## Verificación

- En `ASA1`: `show nameif` (espera: `outside`, `inside`)
- En `ASA1`: `show nat` (espera: `OBJ_LAN`, `dynamic interface`)
- En `ASA1`: `show running-config policy-map` (espera: `inspect icmp`)
