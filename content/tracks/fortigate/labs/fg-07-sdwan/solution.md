```fortios
config system sdwan
    set status enable
    config members
        edit 1
            set interface "port1"
            set gateway 100.64.1.1
        next
        edit 2
            set interface "port2"
            set gateway 100.64.2.1
        next
    end
    config health-check
        edit "PING-SLA"
            set server "100.64.1.1"
            set interval 1000
            set failtime 3
            set members 1 2
        next
    end
end
config router static
    edit 1
        set dst 0.0.0.0 0.0.0.0
        set sdwan-zone "virtual-wan-link"
    next
end
config firewall policy
    edit 1
        set name "LAN-SDWAN"
        set srcintf "port3"
        set dstintf "virtual-wan-link"
        set srcaddr "all"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
        set nat enable
    next
end
```
