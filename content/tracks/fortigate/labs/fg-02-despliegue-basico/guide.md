### Enrutamiento Estático y Primera Política NGFW
En FortiGate, todo tráfico entre interfaces se bloquea por defecto (implicit deny). Debes declarar explícitamente ruta + política Firewall con NAT habilitado.

```fortios
config router static
    edit 1
        set dst 0.0.0.0 0.0.0.0
        set gateway 203.0.113.1
        set device port1
    next
end

config firewall policy
    edit 1
        set name "LAN-TO-WAN"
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
