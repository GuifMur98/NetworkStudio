# Solución — Zone-Based Firewall (ZPF) Multi-Zona: LAN, DMZ, WAN y Self-Zone

```cisco
zone security Z_WAN
zone security Z_LAN
zone security Z_DMZ
class-map type inspect match-any CM_INET
 match protocol tcp
 match protocol udp
 match protocol icmp
class-map type inspect match-all CM_HTTP
 match protocol http
policy-map type inspect PM_INSPECT_ALL
 class type inspect CM_INET
  inspect
 class class-default
  drop
policy-map type inspect PM_WAN_DMZ
 class type inspect CM_HTTP
  inspect
 class class-default
  drop
zone-pair security ZP_LAN_WAN source Z_LAN destination Z_WAN
 service-policy type inspect PM_INSPECT_ALL
zone-pair security ZP_WAN_DMZ source Z_WAN destination Z_DMZ
 service-policy type inspect PM_WAN_DMZ
```

## Verificación

- En `ZPF-R1`: `show zone security` (espera: `Z_WAN`, `Z_LAN`, `Z_DMZ`)
- En `ZPF-R1`: `show zone-pair security` (espera: `ZP_LAN_WAN`, `ZP_WAN_DMZ`)
