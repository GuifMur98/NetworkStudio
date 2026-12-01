```fortios
config system interface
    edit port2
        set ip 192.168.50.1 255.255.255.0
        set allowaccess ping
    next
end
config system dhcp server
    edit 1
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
config firewall address
    edit "RED_LAN_50"
        set subnet 192.168.50.0 255.255.255.0
    next
end
config firewall policy
    edit 1
        set name "LAN50-OUT"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "RED_LAN_50"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
        set nat enable
    next
end
```
