### Objetivo del Laboratorio
Familiarizarse con la jerarquía CLI de **FortiOS** (`config` -> `edit` -> `set` -> `next` -> `end`) y habilitar conectividad básica administrativa e IP en las interfaces `port1` y `port2`.

### Comandos Base en FortiOS
```fortios
config system global
    set hostname FGT1-CORE
end

config system interface
    edit port1
        set mode static
        set ip 10.0.12.1 255.255.255.252
        set allowaccess ping https ssh http
        set alias WAN
    next
    edit port2
        set mode static
        set ip 192.168.10.1 255.255.255.0
        set allowaccess ping https
        set alias LAN
    next
end
```
Verifica con `get system status` y `get system interface physical`.
