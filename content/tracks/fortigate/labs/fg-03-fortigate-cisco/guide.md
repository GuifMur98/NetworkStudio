### Interoperabilidad OSPF entre Cisco IOS y FortiOS
En entornos corporativos es común colocar un FortiGate frente al core Cisco ejecutando **OSPFv2**. Recuerda que el firewall necesita políticas explícitas en ambas direcciones (sin NAT para red privada) además de las rutas OSPF.

```fortios
config router ospf
    set router-id 1.1.1.1
    config area
        edit 0.0.0.0
        next
    end
    config network
        edit 1
            set prefix 10.10.10.0 255.255.255.252
            set area 0.0.0.0
        next
        edit 2
            set prefix 192.168.1.0 255.255.255.0
            set area 0.0.0.0
        next
    end
end
```
