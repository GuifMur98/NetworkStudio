```fortios
! FGT1
config system interface
    edit port1
        set ip 10.10.10.1 255.255.255.252
        set allowaccess ping
    next
    edit port2
        set ip 192.168.1.1 255.255.255.0
        set allowaccess ping
    next
end
config router ospf
    set router-id 1.1.1.1
    config area
        edit 0.0.0.0
        next
    end
    config network
        edit 1
            set prefix 10.10.10.0 255.255.255.252
        next
        edit 2
            set prefix 192.168.1.0 255.255.255.0
        next
    end
end
config firewall policy
    edit 1
        set name "CORP-OUT"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
    next
end
```
```cisco
! R1
conf t
interface Gi0/0
 ip address 10.10.10.2 255.255.255.252
 no shut
interface Lo0
 ip address 172.31.1.1 255.255.255.0
router ospf 1
 router-id 2.2.2.2
 network 10.10.10.0 0.0.0.3 area 0
 network 172.31.1.0 0.0.0.255 area 0
end
```
