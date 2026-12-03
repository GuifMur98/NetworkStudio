# Solución — ccnp-48 RBAC & AAA

```cisco
aaa new-model
aaa authentication login default group tacacs+ local
parser view OPS-NOC
 secret NocView2026
 commands exec include show ip interface
 commands exec include show vlan
```
