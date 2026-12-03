### R1 y R2 (ejemplo base R1)
```text
configure terminal
ip domain name corp.local
crypto key generate rsa general-keys modulus 2048 label KEY-PKI
interface GigabitEthernet0/0
 ip address 10.0.100.1 255.255.255.0
 no shutdown
!
crypto pki trustpoint CORP-CA
 enrollment terminal
 subject-name cn=R1.corp.local
 revocation-check none
 rsakeypair KEY-PKI
!
crypto ikev2 profile IKEV2-PKI
 match identity remote any
 authentication remote rsa-sig
 authentication local rsa-sig
 pki trustpoint CORP-CA
end
```
