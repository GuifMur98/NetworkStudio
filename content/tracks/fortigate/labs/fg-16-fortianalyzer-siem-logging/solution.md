### Configuración FAZ1
```text
config system interface
    edit "port1"
        set ip 10.99.0.20 255.255.255.0
        set allowaccess ping https ssh
    next
end
config system global
    set hostname "FAZ1"
end
```
### Configuración FGT1
```text
config system interface
    edit "port1"
        set ip 10.99.0.1 255.255.255.0
        set allowaccess ping https ssh
    next
    edit "port2"
        set ip 192.168.20.1 255.255.255.0
        set allowaccess ping
    next
end
config log fortianalyzer setting
    set status enable
    set server "10.99.0.20"
    set upload-option realtime
    set reliable enable
end
config firewall policy
    edit 1
        set name "LAN-TO-LOG"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
        set logtraffic all
    next
end
```
