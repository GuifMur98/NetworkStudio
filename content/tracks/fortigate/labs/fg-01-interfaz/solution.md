```fortios
! En FGT1
config system global
    set hostname FGT1-CORE
end
config system interface
    edit port1
        set mode static
        set ip 10.0.12.1 255.255.255.252
        set allowaccess ping https ssh http
    next
    edit port2
        set mode static
        set ip 192.168.10.1 255.255.255.0
        set allowaccess ping
    next
end
```
