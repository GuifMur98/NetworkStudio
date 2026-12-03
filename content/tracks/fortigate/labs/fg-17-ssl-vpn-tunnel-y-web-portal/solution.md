```text
config system interface
    edit "port1"
        set ip 203.0.113.2 255.255.255.252
        set allowaccess ping https ssh
    next
    edit "port2"
        set ip 172.16.10.1 255.255.255.0
        set allowaccess ping
    next
end
config router static
    edit 1
        set gateway 203.0.113.1
        set device "port1"
    next
end
config firewall address
    edit "LAN-172"
        set subnet 172.16.10.0 255.255.255.0
    next
end
config user local
    edit "vpnuser1"
        set type password
        set passwd "FortiPass123!"
    next
end
config user group
    edit "GRP-SSLVPN"
        set member "vpnuser1"
    next
end
config vpn ssl web portal
    edit "tunnel-split"
        set tunnel-mode enable
        set web-mode enable
        set ip-pools "SSLVPN_TUNNEL_ADDR1"
        set split-tunneling enable
        set split-tunneling-routing-address "LAN-172"
    next
end
config vpn ssl settings
    set servercert "Fortinet_Factory"
    set tunnel-ip-pools "SSLVPN_TUNNEL_ADDR1"
    set port 10443
    set source-interface "port1"
    set source-address "all"
    config authentication-rule
        edit 1
            set groups "GRP-SSLVPN"
            set portal "tunnel-split"
        next
    end
end
config firewall policy
    edit 10
        set name "SSLVPN-TO-LAN"
        set srcintf "ssl.root"
        set dstintf "port2"
        set srcaddr "SSLVPN_TUNNEL_ADDR1"
        set dstaddr "LAN-172"
        set groups "GRP-SSLVPN"
        set action accept
        set schedule "always"
        set service "ALL"
        set logtraffic all
    next
end
```
