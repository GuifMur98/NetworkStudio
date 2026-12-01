```cisco
conf t
username rescueadmin secret Rescue2025!
aaa new-model
tacacs server ISE1
 address ipv4 10.0.0.10
 key TacacsSecret123
aaa authentication login default group tacacs+ local
aaa authorization exec default group tacacs+ local
aaa accounting exec default start-stop group tacacs+
end
```
