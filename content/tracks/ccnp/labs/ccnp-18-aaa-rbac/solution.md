```cisco
conf t
aaa new-model
enable secret ClassAdmin1!
parser view OPER-L1
 secret OperL1Pass!
 commands exec include show ip interface brief
 commands exec include ping
end
```
