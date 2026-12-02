# Solución Completa — Enrutamiento eBGP en FortiGate hacia ISP Cisco IOS

```fortios
! FGT1
config router bgp
    set as 65100
    set router-id 1.1.1.1
    config neighbor
        edit "203.0.113.1"
            set remote-as 65001
        next
    end
    config network
        edit 1
            set prefix 10.100.1.0 255.255.255.0
        next
    end
end
```

## Verificación Esperada

- En `FGT1`: `get router info bgp summary` (espera: `203.0.113.1`, `65001`)
- En `ISP-R1`: `show ip bgp` (espera: `10.100.1.0`)
