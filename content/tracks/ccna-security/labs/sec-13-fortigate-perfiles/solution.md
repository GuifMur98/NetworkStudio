```fortios
config firewall policy
 edit 1
  set name "SEC-UTM-OUT"
  set srcintf "port2"
  set dstintf "port1"
  set srcaddr "all"
  set dstaddr "all"
  set action accept
  set schedule "always"
  set service "ALL"
  set utm-status enable
  set av-profile "default"
  set ips-sensor "default"
  set logtraffic all
  set nat enable
 next
end
```
