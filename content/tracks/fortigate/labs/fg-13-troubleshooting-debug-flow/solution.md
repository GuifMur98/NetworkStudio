# Solución Completa — Troubleshooting CLI Avanzado: Packet Sniffer, Debug Flow y Sesiones

```fortios
diagnose debug flow filter addr 192.168.13.10
diagnose debug flow trace start 10
diagnose debug enable
! ... lanzar ping desde PC1 y observar Denied by forward policy check (policy 0) ...
diagnose debug disable
config firewall policy
    edit 1
        set name "FIX_LAN_TO_REM"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
        set nat enable
    next
end
```

## Verificación Esperada

- En `FGT1`: `show firewall policy` (espera: `set action accept`, `port2`, `port1`)
- En `FGT1`: `get router info routing-table all` (espera: `192.168.13.0/24`)
