```cisco
conf t
ip access-list standard ADMIN-SSH
 permit host 10.10.99.50
 deny any log
line vty 0 4
 access-class ADMIN-SSH in
 transport input ssh
end
```
