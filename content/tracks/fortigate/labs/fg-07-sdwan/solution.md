# Solución Completa — FortiGate: SD-WAN con dos proveedores

## Configuración por Dispositivo

### FGT1 (FortiOS)

```fortios
config system interface
    edit "port1"
        set mode static
        set ip 100.64.1.2 255.255.255.252
        set allowaccess ping
        set alias "ISP-A"
    next
    edit "port2"
        set mode static
        set ip 100.64.2.2 255.255.255.252
        set allowaccess ping
        set alias "ISP-B"
    next
    edit "port3"
        set mode static
        set ip 192.168.70.1 255.255.255.0
        set allowaccess ping
        set alias "LAN"
    next
end

config system sdwan
    set status enable
    config members
        edit 1
            set interface "port1"
            set gateway 100.64.1.1
            set cost 10
        next
        edit 2
            set interface "port2"
            set gateway 100.64.2.1
            set cost 20
        next
    end
    config health-check
        edit "PING-SLA"
            set server "8.8.8.8"
            set protocol ping
            set interval 1000
            set failtime 3
            set recoverytime 3
            set members 1 2
            config sla
                edit 1
                    set latency-threshold 150
                    set jitter-threshold 50
                    set packetloss-threshold 5
                next
            end
        next
    end
    config service
        edit 1
            set name "PREFER-ISP-A-SLA"
            set mode sla
            set dst "all"
            set src "all"
            config sla
                edit "PING-SLA"
                    set id 1
                next
            end
            set priority-members 1 2
        next
    end
end

config router static
    edit 1
        set dst 0.0.0.0 0.0.0.0
        set sdwan-zone "virtual-wan-link"
    next
end

config firewall policy
    edit 1
        set name "LAN-SDWAN"
        set srcintf "port3"
        set dstintf "virtual-wan-link"
        set srcaddr "all"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
        set nat enable
    next
end
```

### ISP-A e ISP-B (Cisco IOS)

```cisco
! ISP-A
configure terminal
interface GigabitEthernet0/0
 ip address 100.64.1.1 255.255.255.252
 no shutdown
interface Loopback0
 ip address 8.8.8.8 255.255.255.255
end

! ISP-B
configure terminal
interface GigabitEthernet0/0
 ip address 100.64.2.1 255.255.255.252
 no shutdown
interface Loopback0
 ip address 8.8.8.8 255.255.255.255
end
```

### PC1 (VPCS)

```text
ip 192.168.70.10/24 192.168.70.1
```

## Explicación Técnica

Al habilitar `config system sdwan`, `FGT1` agrupa `port1` (`ISP-A`, costo 10) y `port2` (`ISP-B`, costo 20) dentro de la zona lógica `virtual-wan-link`. El monitor `PING-SLA` envía sondas ICMP cada 1000 ms hacia `8.8.8.8` por ambos enlaces de forma simultánea y evalúa si cumplen con los umbrales definidos (`latency-threshold 150`, `packetloss-threshold 5`).

La regla SD-WAN `PREFER-ISP-A-SLA` en modo `sla` selecciona el primer miembro de `priority-members` que satisface el SLA, manteniendo el tráfico sobre `ISP-A` en condiciones normales. Si `ISP-A` falla durante tres intervalos consecutivos (`failtime 3`) o supera el umbral de pérdida, FortiOS lo marca como fuera de SLA y conmuta automáticamente hacia `ISP-B` apoyado por la ruta estática hacia `virtual-wan-link` y la política `LAN-SDWAN` con `nat enable`.

## Verificación Esperada

```text
FGT1 # show system sdwan
config system sdwan
    set status enable
    config members
        edit 1
            set interface "port1"
            set gateway 100.64.1.1
        ...
    config health-check
        edit "PING-SLA"
            set server "8.8.8.8"
            ...

FGT1 # diagnose sys sdwan health-check
Health Check(PING-SLA):
Seq(1 port1): state(alive), packet-loss(0.000%) latency(1.420), sla_map=0x1
Seq(2 port2): state(alive), packet-loss(0.000%) latency(1.510), sla_map=0x1
```
