```text
config system interface
    edit "port1"
        set ip 200.10.0.2 255.255.255.252
        set allowaccess ping
    next
    edit "port2"
        set ip 10.40.0.1 255.255.255.0
        set allowaccess ping https ssh
    next
end
config user ldap
    edit "OPENLDAP-CORP"
        set server "10.40.0.50"
        set cnid "uid"
        set dn "dc=corp,dc=local"
        set type regular
        set username "cn=admin,dc=corp,dc=local"
        set password "Password123!"
    next
end
config user group
    edit "GRP-TI-LDAP"
        set member "OPENLDAP-CORP"
    next
end
config firewall policy
    edit 1
        set name "LAN-IDENTITY"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set groups "GRP-TI-LDAP"
        set action accept
        set schedule "always"
        set service "ALL"
        set nat enable
    next
end
```
