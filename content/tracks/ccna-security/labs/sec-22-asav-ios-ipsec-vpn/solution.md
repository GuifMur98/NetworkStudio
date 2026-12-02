# Solución — VPN IPsec Site-to-Site Multi-Vendor: Cisco ASAv ↔ Cisco IOS (vios-l3)

```cisco
! ASA-HQ (resumen clave)
crypto ikev1 enable outside
crypto ikev1 policy 10
 authentication pre-share
 encryption aes-256
 hash sha
 group 14
tunnel-group 198.51.100.2 type ipsec-l2l
tunnel-group 198.51.100.2 ipsec-attributes
 ikev1 pre-shared-key VpnSecreta2026
```

## Verificación

- En `ASA-HQ`: `show crypto ikev1 sa` (espera: `IKE`)
- En `R-BRANCH`: `show crypto map` (espera: `10.22.0.0`, `203.0.113.2`)
