# Solución Completa — Perfiles NGFW UTM: SSL Inspection, Application Control e IPS Sensor

```fortios
config ips sensor
    edit "IPS_NOC"
    next
end
config application list
    edit "APP_CORP"
    next
end
config firewall policy
    edit 1
        set name "LAN_WAN_NGFW"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
        set utm-status enable
        set ssl-ssh-profile "certificate-inspection"
        set ips-sensor "IPS_NOC"
        set application-list "APP_CORP"
        set nat enable
    next
end
```

## Verificación Esperada

- En `FGT1`: `show firewall policy` (espera: `utm-status enable`, `certificate-inspection`)
- En `FGT1`: `show ips sensor` (espera: `IPS_NOC`)
