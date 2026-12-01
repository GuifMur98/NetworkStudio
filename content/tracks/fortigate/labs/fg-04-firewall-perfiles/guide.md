### Perfiles NGFW y Orden de Evaluación
Las políticas de firewall se evalúan **de arriba hacia abajo** (first-match). Coloca reglas de bloqueo específico (ej. `DENY-TELNET`) arriba de las reglas `ACCEPT` generales con UTM habilitado.

```fortios
config firewall policy
    edit 1
        set name "BLOCK-INSECURE-TELNET"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set action deny
        set schedule "always"
        set service "TELNET"
        set logtraffic all
    next
    edit 2
        set name "LAN-SECURE-OUT"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "HTTP" "HTTPS" "DNS" "PING"
        set utm-status enable
        set av-profile "default"
        set webfilter-profile "default"
        set ips-sensor "default"
        set logtraffic all
        set nat enable
    next
end
```
