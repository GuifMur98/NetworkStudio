### Arquitectura SD-WAN en FortiOS 7.x
SD-WAN desacopla las decisiones de enrutamiento de la tabla estática tradicional midiendo **latencia, jitter y pérdida de paquetes** en tiempo real sobre ambos proveedores.

```fortios
config system sdwan
    set status enable
    config members
        edit 1
            set interface "port1"
            set gateway 100.64.1.1
        next
        edit 2
            set interface "port2"
            set gateway 100.64.2.1
        next
    end
    config health-check
        edit "PING-SLA"
            set server "100.64.1.1"
            set members 1 2
        next
    end
end
```
