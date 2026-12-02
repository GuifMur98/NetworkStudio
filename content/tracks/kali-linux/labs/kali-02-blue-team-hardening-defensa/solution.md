# Solución — Blue Team vs Red Team: Detección Nmap, ACL de Bloqueo y Re-Test

```cisco
! FW-R1
ip access-list extended ACL_BLUETEAM
 permit tcp any host 10.90.0.10 eq 443
 deny ip any any log
interface GigabitEthernet0/0
 ip access-group ACL_BLUETEAM in
line vty 0 4
 transport input ssh
```

## Verificación

- En `FW-R1`: `show access-lists ACL_BLUETEAM` (espera: `deny`, `permit tcp`)
- En `FW-R1`: `show line vty 0 4` (espera: `ssh`)
