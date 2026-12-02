# Solución Completa — Desafío Integrador NSE4/FCP: SD-WAN Dual-ISP + VPN IPsec + OSPF

```fortios
config system sdwan
    set status enable
    config members
        edit 1
            set interface "port1"
            set gateway 203.0.113.1
        next
        edit 2
            set interface "port2"
            set gateway 198.51.100.1
        next
    end
end
config router static
    edit 1
        set dst 0.0.0.0 0.0.0.0
        set sdwan-zone "virtual-wan-link"
    next
end
config router ospf
    config area
        edit 0.0.0.0
        next
    end
    config network
        edit 1
            set prefix 10.14.0.0 255.255.255.252
        next
    end
end
```

## Verificación Esperada

- En `FGT-HQ`: `diagnose sys sdwan member` (espera: `port1`, `port2`)
- En `FGT-HQ`: `get router info ospf neighbor` (espera: `Full`)
- En `FGT-HQ`: `show firewall policy` (espera: `virtual-wan-link`)
