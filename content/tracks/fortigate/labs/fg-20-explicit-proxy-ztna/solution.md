```text
config system interface
    edit "port1"
        set ip 203.0.113.2 255.255.255.252
        set allowaccess ping
    next
    edit "port2"
        set ip 192.168.60.1 255.255.255.0
        set allowaccess ping https ssh
        set explicit-web-proxy enable
    next
end
config web-proxy explicit
    set status enable
    set http-incoming-port 8080
end
config firewall proxy-policy
    edit 1
        set proxy explicit-web
        set dstintf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set service "webproxy"
        set action accept
        set schedule "always"
        set logtraffic all
    next
end
```
