# Solución — Hardening CCNP: CoPP Estratificado, uRPF, BGP MD5 y TTL Security

```cisco
ip access-list extended ACL_BGP_CTRL
 permit tcp any eq bgp any
 permit tcp any any eq bgp
class-map match-all CM_BGP_CTRL
 match access-group name ACL_BGP_CTRL
policy-map PM_COPP
 class CM_BGP_CTRL
  police 512000 16000 conform-action transmit exceed-action transmit
 class class-default
  police 64000 8000 conform-action transmit exceed-action drop
control-plane
 service-policy input PM_COPP
!
interface GigabitEthernet0/0
 ip verify unicast source reachable-via rx
router bgp 65100
 neighbor 203.0.113.1 password BgpKey2026
 neighbor 203.0.113.1 ttl-security hops 1
```

## Verificación

- En `EDGE-R1`: `show policy-map control-plane` (espera: `PM_COPP`)
- En `EDGE-R1`: `show ip interface GigabitEthernet0/0` (espera: `IP verify source reachable-via RX`)
- En `EDGE-R1`: `show ip bgp neighbors` (espera: `TTL Security`, `MD5`)
