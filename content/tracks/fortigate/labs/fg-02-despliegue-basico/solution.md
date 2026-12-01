```fortios
! FGT1
config system interface
    edit port1
        set ip 203.0.113.2 255.255.255.252
        set allowaccess ping https ssh
    next
    edit port2
        set ip 172.16.10.1 255.255.255.0
        set allowaccess ping
    next
end
config router static
    edit 1
        set gateway 203.0.113.1
        set device port1
    next
end
config firewall policy
    edit 1
        set name "LAN-TO-WAN"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
        set nat enable
    next
end

! ISP-R1
conf t
interface Gi0/0
 ip addr 203.0.113.1 255.255.255.252
 no shut
interface Lo0
 ip addr 8.8.8.8 255.255.255.255
end

! PC1
ip 172.16.10.10/24 172.16.10.1
```
