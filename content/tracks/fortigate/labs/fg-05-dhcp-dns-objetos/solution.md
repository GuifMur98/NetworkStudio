# Solución Completa — FortiGate: DHCP, DNS y objetos de dirección

## Configuración por Dispositivo

### FGT1 (FortiOS)

```fortios
config system interface
    edit "port1"
        set mode static
        set ip 203.0.113.2 255.255.255.252
        set allowaccess ping
    next
    edit "port2"
        set mode static
        set ip 192.168.50.1 255.255.255.0
        set allowaccess ping
    next
end

config system dhcp server
    edit 1
        set dns-service specify
        set dns-server1 1.1.1.1
        set default-gateway 192.168.50.1
        set netmask 255.255.255.0
        set interface "port2"
        config ip-range
            edit 1
                set start-ip 192.168.50.100
                set end-ip 192.168.50.150
            next
        end
    next
end

config firewall address
    edit "RED_LAN_50"
        set subnet 192.168.50.0 255.255.255.0
    next
end

config firewall addrgrp
    edit "GRP_CORP"
        set member "RED_LAN_50"
    next
end

config firewall policy
    edit 1
        set name "LAN50-OUT"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "RED_LAN_50"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
        set nat enable
    next
end
```

### PC1 (VPCS)

```text
ip dhcp
```

## Explicación Técnica

El servidor DHCP integrado en FortiOS permite entregar parámetros de red directamente desde la interfaz `port2` sin desplegar un servidor externo. Al establecer `set dns-service specify` junto con `set dns-server1 1.1.1.1`, los clientes como `PC1` reciben el DNS público deseado además de la puerta de enlace `192.168.50.1` y una IP dentro del rango `192.168.50.100`–`192.168.50.150`.

En el plano de seguridad, declarar el objeto `RED_LAN_50` (`192.168.50.0/24`) y vincularlo al grupo `GRP_CORP` evita políticas permisivas basadas en `"all"`. Al referenciar `"RED_LAN_50"` en `set srcaddr` de la política `LAN50-OUT`, FortiGate garantiza que solo los hosts pertenecientes al segmento autorizado puedan salir hacia `port1` con traducción NAT, manteniendo las reglas modulares y listas para escalar mediante grupos de direcciones.

## Verificación Esperada

```text
FGT1 # show system dhcp server
config system dhcp server
    edit 1
        set dns-service specify
        set default-gateway 192.168.50.1
        set netmask 255.255.255.0
        set interface "port2"
        config ip-range
            edit 1
                set start-ip 192.168.50.100
                set end-ip 192.168.50.150
            next
        end
        set dns-server1 1.1.1.1
    next
end

FGT1 # show firewall address
config firewall address
    edit "RED_LAN_50"
        set subnet 192.168.50.0 255.255.255.0
    next
end

FGT1 # show firewall policy
config firewall policy
    edit 1
        set name "LAN50-OUT"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "RED_LAN_50"
        ...
    next
end
```
