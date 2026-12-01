```fortios
! FGT-HQ
config vpn ipsec phase1-interface
    edit "VPN-TO-BR"
        set interface "port1"
        set peertype any
        set proposal des-sha1
        set remote-gw 203.0.113.2
        set psksecret cisco123vpn
    next
end
config vpn ipsec phase2-interface
    edit "VPN-P2"
        set phase1name "VPN-TO-BR"
        set proposal des-sha1
        set src-subnet 10.1.0.0 255.255.255.0
        set dst-subnet 10.2.0.0 255.255.255.0
    next
end
config router static
    edit 1
        set gateway 198.51.100.1
        set device "port1"
    next
    edit 2
        set dst 10.2.0.0 255.255.255.0
        set device "VPN-TO-BR"
    next
end
```
