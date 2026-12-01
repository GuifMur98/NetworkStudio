```fortios
config system interface
    edit port1
        set ip 198.51.100.2 255.255.255.252
        set allowaccess ping https ssh
    next
    edit port2
        set ip 10.20.20.1 255.255.255.0
        set allowaccess ping
    next
end
config firewall policy
    edit 1
        set name "BLOCK-TELNET"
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
        set service "ALL"
        set utm-status enable
        set av-profile "default"
        set webfilter-profile "default"
        set ips-sensor "default"
        set logtraffic all
        set nat enable
    next
end
```
