```cisco
conf t
port-channel load-balance src-dst-ip
interface range Gi0/0 - 1
 channel-group 1 mode active
 lacp rate fast
end
```
