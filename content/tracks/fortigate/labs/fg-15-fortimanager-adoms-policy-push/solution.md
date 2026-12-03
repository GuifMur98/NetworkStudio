### Configuración en FMG1 (FortiManager CLI)
```text
config system interface
    edit "port1"
        set ip 10.99.0.10 255.255.255.0
        set allowaccess ping https ssh fgfm
    next
end
config system global
    set hostname "FMG1"
    set adom-status enable
end
```
### Configuración en FGT1
```text
config system interface
    edit "port1"
        set ip 10.99.0.1 255.255.255.0
        set allowaccess ping https ssh fgfm
    next
    edit "port2"
        set ip 192.168.10.1 255.255.255.0
        set allowaccess ping
    next
end
config system central-management
    set type fortimanager
    set fmg "10.99.0.10"
end
```
### Verificación
- En FGT1 ejecuta `diagnose fdsm central-mgmt-status` y `execute ping 10.99.0.10`.
