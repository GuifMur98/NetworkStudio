# Solución Completa — Publicación Web en DMZ con Virtual IP (DNAT / Port Forwarding)

```fortios
config system interface
    edit "port1"
        set ip 203.0.113.2 255.255.255.252
        set allowaccess ping
    next
    edit "port2"
        set ip 172.16.50.1 255.255.255.0
        set allowaccess ping
    next
end
config firewall vip
    edit "VIP_DMZ_WEB"
        set extip 203.0.113.2
        set mappedip "172.16.50.10"
        set extintf "port1"
        set portforward enable
        set extport 8080
        set mappedport 80
    next
end
config firewall policy
    edit 1
        set name "WAN_TO_DMZ"
        set srcintf "port1"
        set dstintf "port2"
        set srcaddr "all"
        set dstaddr "VIP_DMZ_WEB"
        set action accept
        set schedule "always"
        set service "ALL"
    next
end
```

## Verificación Esperada

- En `FGT1`: `show firewall vip` (espera: `VIP_DMZ_WEB`, `172.16.50.10`)
- En `FGT1`: `show firewall policy` (espera: `VIP_DMZ_WEB`)
