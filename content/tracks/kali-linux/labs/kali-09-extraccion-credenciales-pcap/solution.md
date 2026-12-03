### Remediación Final en R-LEGACY
```text
configure terminal
ip domain name pcap.local
crypto key generate rsa modulus 2048
ip ssh version 2
line vty 0 4
 login local
 transport input ssh
end
```
