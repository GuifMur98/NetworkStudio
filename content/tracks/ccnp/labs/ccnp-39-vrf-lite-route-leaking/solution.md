# Solución — VRF-Lite con Route Leaking Controlado vía MP-BGP Route-Targets

```cisco
vrf definition CORP
 rd 65000:10
 address-family ipv4
  route-target export 65000:10
  route-target import 65000:10
  route-target import 65000:99
!
vrf definition SERVICIOS
 rd 65000:99
 address-family ipv4
  route-target export 65000:99
  route-target import 65000:99
  route-target import 65000:10
!
router bgp 65000
 address-family ipv4 vrf CORP
  redistribute connected
 address-family ipv4 vrf SERVICIOS
  redistribute connected
```

## Verificación

- En `CORE-VRF`: `show ip route vrf CORP` (espera: `10.99.1.0`)
- En `CORE-VRF`: `show vrf brief` (espera: `CORP`, `SERVICIOS`)
