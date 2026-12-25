# Solución Completa — Enrutamiento eBGP en FortiGate hacia ISP Cisco IOS

## FGT1 (`fortigate`)

```fortios
config system interface
    edit "port1"
        set ip 203.0.113.2 255.255.255.252
        set allowaccess ping ssh https
    next
    edit "port2"
        set ip 10.100.1.1 255.255.255.0
        set allowaccess ping ssh
    next
end

config router bgp
    set as 65100
    set router-id 1.1.1.1
    config neighbor
        edit "203.0.113.1"
            set remote-as 65001
        next
    end
    config network
        edit 1
            set prefix 10.100.1.0 255.255.255.0
        next
    end
end
```

## ISP-R1 (`vios-l3`)

```cisco
enable
configure terminal
hostname ISP-R1
interface GigabitEthernet0/0
 ip address 203.0.113.1 255.255.255.252
 no shutdown
!
interface Loopback0
 ip address 198.51.100.1 255.255.255.0
!
router bgp 65001
 bgp router-id 2.2.2.2
 bgp log-neighbor-changes
 neighbor 203.0.113.2 remote-as 65100
 network 198.51.100.0 mask 255.255.255.0
end
write memory
```

## Explicación Técnica y Verificación

- **Por qué cumple:** En FortiOS, el comando `config network` bajo `config router bgp` solo anuncia un prefijo si existe exactamente esa ruta en la tabla de enrutamiento del FortiGate (en este caso la subred directamente conectada `10.100.1.0/24` en `port2`). En `ISP-R1`, `Loopback0` usa máscara `/24` coincidiendo exactamente con `network 198.51.100.0 mask 255.255.255.0`. Recuerda crear políticas de firewall en `FGT1` si deseas permitir tránsito de usuarios entre `port2` y `port1`.
- **Verificación esperada:**
  - En `FGT1`: `get router info bgp summary` muestra vecino `203.0.113.1`, AS `65001` y `State/PfxRcd = 1`; `get router info routing-table bgp` lista `198.51.100.0/24`.
  - En `ISP-R1`: `show ip bgp` muestra `*> 10.100.1.0/24` aprendido desde `203.0.113.2` con AS Path `65100`.
