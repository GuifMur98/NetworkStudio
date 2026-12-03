### FGT-ROOT
```text
config system interface
    edit "port1"
        set ip 10.100.0.1 255.255.255.0
        set allowaccess ping https ssh fabric
    next
end
config log fortianalyzer setting
    set status enable
    set server "10.100.0.20"
end
config system csf
    set status enable
    set group-name "FABRIC-CORP"
end
```
### FGT-BRANCH
```text
config system interface
    edit "port1"
        set ip 10.100.0.2 255.255.255.0
        set allowaccess ping https ssh fabric
    next
end
config log fortianalyzer setting
    set status enable
    set server "10.100.0.20"
end
config system csf
    set status enable
    set upstream "10.100.0.1"
end
```
