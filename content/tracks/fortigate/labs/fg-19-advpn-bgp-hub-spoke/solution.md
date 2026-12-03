### FGT-HUB
```text
config system interface
    edit "port1"
        set ip 200.1.0.2 255.255.255.252
        set allowaccess ping
    next
end
config router static
    edit 1
        set gateway 200.1.0.1
        set device "port1"
    next
end
config vpn ipsec phase1-interface
    edit "HUB-VPN"
        set type dynamic
        set interface "port1"
        set peertype any
        set net-device disable
        set proposal aes256-sha256
        set auto-discovery-sender enable
        set exchange-interface-ip enable
        set psksecret "AdvpnSecret2026!"
    next
end
config vpn ipsec phase2-interface
    edit "HUB-VPN"
        set phase1name "HUB-VPN"
        set proposal aes256-sha256
    next
end
config system interface
    edit "HUB-VPN"
        set ip 10.255.0.1 255.255.255.255
        set remote-ip 10.255.0.254 255.255.255.0
    next
end
config router bgp
    set as 65100
    set router-id 10.255.0.1
    config neighbor-group
        edit "SPOKES"
            set remote-as 65100
            set route-reflector-client enable
        next
    end
    config neighbor-range
        edit 1
            set prefix 10.255.0.0 255.255.255.0
            set neighbor-group "SPOKES"
        next
    end
end
```
### FGT-SPOKE1 (análogo en SPOKE2 con .12 y loopback 10.12.0.1)
```text
config vpn ipsec phase1-interface
    edit "TO-HUB"
        set interface "port1"
        set remote-gw 200.1.0.2
        set auto-discovery-receiver enable
        set exchange-interface-ip enable
        set add-route disable
        set psksecret "AdvpnSecret2026!"
    next
end
config vpn ipsec phase2-interface
    edit "TO-HUB"
        set phase1name "TO-HUB"
    next
end
config system interface
    edit "TO-HUB"
        set ip 10.255.0.11 255.255.255.255
        set remote-ip 10.255.0.1 255.255.255.0
    next
end
```
