# Solución — ccnp-47 6VPE MP-BGP

```cisco
vrf definition CUST-V6
 rd 65000:6
 address-family ipv6
  route-target export 65000:6
  route-target import 65000:6
```
