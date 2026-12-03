# Solución — ccnp-50 CSR1000v FlexVPN

```cisco
crypto ikev2 keyring KEY-FLEX
 peer SPOKE
  address 203.0.113.2 255.255.255.255
  pre-shared-key FlexKey2026!
crypto ikev2 profile PROF-FLEX
 match identity remote address 203.0.113.2 255.255.255.255
 authentication remote pre-share
 authentication local pre-share
 keyring local KEY-FLEX
 virtual-template 1
```
