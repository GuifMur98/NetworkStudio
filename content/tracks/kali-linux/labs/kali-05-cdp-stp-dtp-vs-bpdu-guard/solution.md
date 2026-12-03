```text
# En SW-ACC
configure terminal
interface GigabitEthernet0/1
 switchport mode access
 switchport nonegotiate
 no cdp enable
 spanning-tree portfast
 spanning-tree bpduguard enable
end
```
