```cisco
conf t
ip http server
ip http secure-server
ip domain-name yang.local
crypto key generate rsa modulus 2048
username admin privilege 15 secret cisco
end
```
