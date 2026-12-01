```fortios
config system global
 set hostname FGT-SEC
end
config system interface
 edit port1
  set ip 10.0.12.1 255.255.255.252
  set allowaccess ping
 next
 edit port2
  set ip 192.168.10.1 255.255.255.0
  set allowaccess ping https ssh
 next
end
```
