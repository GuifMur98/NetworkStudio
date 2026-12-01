### Objetos de Dirección y DHCP en FortiGate
Evita dejar `srcaddr "all"` en producción; define objetos de red específicos y usa DHCP integrado en interfaces de sucursal.

```fortios
config system dhcp server
    edit 1
        set dns-service default
        set default-gateway 192.168.50.1
        set netmask 255.255.255.0
        set interface "port2"
        config ip-range
            edit 1
                set start-ip 192.168.50.100
                set end-ip 192.168.50.150
            next
        end
    next
end
```
