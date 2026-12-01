```fortios
config user local
    edit "ing_redes"
        set type password
        set passwd CiscoLab2025!
    next
    edit "auditor"
        set type password
        set passwd AuditLab2025!
    next
end
config user group
    edit "GRP-TI"
        set member "ing_redes" "auditor"
    next
end
config firewall policy
    edit 1
        set name "AUTH-USERS-OUT"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set groups "GRP-TI"
        set action accept
        set schedule "always"
        set service "HTTP" "HTTPS"
        set nat enable
    next
end
```
