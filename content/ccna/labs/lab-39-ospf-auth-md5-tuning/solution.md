# Solución Completa — OSPFv2 con Autenticación MD5, Reference-Bandwidth y Passive-Interface

```cisco
! R1 y R2 (ajustando interfaces LAN)
configure terminal
interface GigabitEthernet0/0
 ip ospf authentication message-digest
 ip ospf message-digest-key 1 md5 OspfClave2026
router ospf 1
 auto-cost reference-bandwidth 10000
 passive-interface default
 no passive-interface GigabitEthernet0/0
 network 10.0.12.0 0.0.0.3 area 0
 network 192.168.1.0 0.0.0.255 area 0
end
```

## Verificación Esperada

- En `R1`: `show ip ospf neighbor` (espera: `FULL`)
- En `R1`: `show ip ospf interface GigabitEthernet0/0` (espera: `Cryptographic authentication enabled`)
- En `R1`: `show ip route ospf` (espera: `192.168.2.0`)
