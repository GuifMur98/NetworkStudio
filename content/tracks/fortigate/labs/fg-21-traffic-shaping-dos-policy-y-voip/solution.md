```text
config firewall shaper traffic-shaper
    edit "SHAPER-VOIP"
        set guaranteed-bandwidth 2048
        set maximum-bandwidth 4096
        set priority high
    next
end
config firewall shaper per-ip-shaper
    edit "PER-IP-5M"
        set max-bandwidth 5000
    next
end
config firewall traffic-shaping-policy
    edit 1
        set name "QOS-LAN-WAN"
        set service "ALL"
        set srcaddr "all"
        set dstaddr "all"
        set dstintf "port1"
        set traffic-shaper "SHAPER-VOIP"
        set per-ip-shaper "PER-IP-5M"
    next
end
config firewall DoS-policy
    edit 1
        set interface "port1"
        set srcaddr "all"
        set dstaddr "all"
        set service "ALL"
        config anomaly
            edit "tcp_syn_flood"
                set status enable
                set action block
                set threshold 200
            next
        end
    next
end
```
