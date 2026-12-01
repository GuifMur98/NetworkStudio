```fortios
! FGT-HQ
config vpn ipsec phase1-interface
 edit "S2S-SEC"
  set interface "port1"
  set proposal des-sha1
  set remote-gw 203.0.113.2
  set psksecret SecTunnel2025!
 next
end
```
