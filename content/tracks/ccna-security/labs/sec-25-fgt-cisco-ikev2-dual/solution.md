# Solución — Integrador Multi-Vendor: FortiGate ↔ Cisco IOS IPsec IKEv2

```cisco
! R-SITE
crypto ikev2 proposal PROP_FGT
 encryption aes-cbc-256
 integrity sha256
 group 14
crypto ikev2 keyring KR_FGT
 peer FGT_HQ
  address 203.0.113.2
  pre-shared-key VpnMultiVendor2026
crypto ikev2 profile PROF_FGT
 match identity remote address 203.0.113.2 255.255.255.255
 authentication remote pre-share
 authentication local pre-share
 keyring local KR_FGT
crypto ipsec transform-set TS_FGT esp-aes 256 esp-sha256-hmac
crypto ipsec profile IPSEC_FGT
 set transform-set TS_FGT
 set ikev2-profile PROF_FGT
interface Tunnel0
 ip address 172.31.25.2 255.255.255.252
 tunnel source GigabitEthernet0/0
 tunnel mode ipsec ipv4
 tunnel destination 203.0.113.2
 tunnel protection ipsec profile IPSEC_FGT
```

## Verificación

- En `R-SITE`: `show crypto ikev2 sa` (espera: `READY`)
- En `FGT-HQ`: `diagnose vpn ike gateway list` (espera: `198.51.100.2`)
