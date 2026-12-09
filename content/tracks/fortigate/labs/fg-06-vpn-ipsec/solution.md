# Solución Completa — FortiGate: VPN IPsec sitio a sitio

## Configuración por Dispositivo

### FGT-HQ (FortiOS)

```fortios
config system interface
    edit "port1"
        set mode static
        set ip 198.51.100.2 255.255.255.252
        set allowaccess ping https ssh
    next
    edit "port2"
        set mode static
        set ip 10.1.0.1 255.255.255.0
        set allowaccess ping
    next
end

config vpn ipsec phase1-interface
    edit "VPN-TO-BR"
        set interface "port1"
        set peertype any
        set proposal des-sha1
        set dhgrp 2
        set remote-gw 203.0.113.2
        set psksecret cisco123vpn
    next
end

config vpn ipsec phase2-interface
    edit "VPN-P2-BR"
        set phase1name "VPN-TO-BR"
        set proposal des-sha1
        set dhgrp 2
        set auto-negotiate enable
        set src-subnet 10.1.0.0 255.255.255.0
        set dst-subnet 10.2.0.0 255.255.255.0
    next
end

config router static
    edit 1
        set dst 0.0.0.0 0.0.0.0
        set gateway 198.51.100.1
        set device "port1"
    next
    edit 2
        set dst 10.2.0.0 255.255.255.0
        set device "VPN-TO-BR"
    next
end

config firewall policy
    edit 1
        set name "HQ-TO-BR"
        set srcintf "port2"
        set dstintf "VPN-TO-BR"
        set srcaddr "all"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
    next
    edit 2
        set name "BR-TO-HQ"
        set srcintf "VPN-TO-BR"
        set dstintf "port2"
        set srcaddr "all"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
    next
end
```

### FGT-BR (FortiOS)

```fortios
config system interface
    edit "port1"
        set mode static
        set ip 203.0.113.2 255.255.255.252
        set allowaccess ping https ssh
    next
    edit "port2"
        set mode static
        set ip 10.2.0.1 255.255.255.0
        set allowaccess ping
    next
end

config vpn ipsec phase1-interface
    edit "VPN-TO-HQ"
        set interface "port1"
        set peertype any
        set proposal des-sha1
        set dhgrp 2
        set remote-gw 198.51.100.2
        set psksecret cisco123vpn
    next
end

config vpn ipsec phase2-interface
    edit "VPN-P2-HQ"
        set phase1name "VPN-TO-HQ"
        set proposal des-sha1
        set dhgrp 2
        set auto-negotiate enable
        set src-subnet 10.2.0.0 255.255.255.0
        set dst-subnet 10.1.0.0 255.255.255.0
    next
end

config router static
    edit 1
        set dst 0.0.0.0 0.0.0.0
        set gateway 203.0.113.1
        set device "port1"
    next
    edit 2
        set dst 10.1.0.0 255.255.255.0
        set device "VPN-TO-HQ"
    next
end

config firewall policy
    edit 1
        set name "BR-TO-HQ"
        set srcintf "port2"
        set dstintf "VPN-TO-HQ"
        set srcaddr "all"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
    next
    edit 2
        set name "HQ-TO-BR"
        set srcintf "VPN-TO-HQ"
        set dstintf "port2"
        set srcaddr "all"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
    next
end
```

### ISP (Cisco IOS)

```cisco
configure terminal
interface GigabitEthernet0/0
 ip address 198.51.100.1 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 ip address 203.0.113.1 255.255.255.252
 no shutdown
end
```

### PC-HQ y PC-BR (VPCS)

```text
! PC-HQ
ip 10.1.0.10/24 10.1.0.1

! PC-BR
ip 10.2.0.10/24 10.2.0.1
```

## Explicación Técnica

La arquitectura *Route-Based VPN* de FortiGate crea una interfaz virtual lógica (`VPN-TO-BR` en `FGT-HQ` y `VPN-TO-HQ` en `FGT-BR`) vinculada al bloque `phase1-interface`. Ambos pares negocian IKE Fase 1 sobre el transporte público enrutado por `ISP` utilizando propuestas simétricas (`des-sha1`, grupo Diffie-Hellman 2 y la misma clave `psksecret`), compatibles con la licencia de evaluación de FortiOS KVM.

En Fase 2 (`phase2-interface`), los selectores se configuran de forma espejada (`10.1.0.0/24 <-> 10.2.0.0/24`) con `auto-negotiate enable` para mantener el túnel levantado proactivamente. Finalmente, las rutas estáticas hacia las LAN remotas apuntando a la interfaz virtual del túnel y las políticas bidireccionales sin NAT permiten que el tráfico entre `PC-HQ` y `PC-BR` se encapsule en ESP preservando su direccionamiento privado original.

## Verificación Esperada

```text
FGT-HQ # show vpn ipsec phase1-interface
config vpn ipsec phase1-interface
    edit "VPN-TO-BR"
        set interface "port1"
        set proposal des-sha1
        set remote-gw 203.0.113.2
        ...
    next
end

FGT-HQ # get vpn ipsec tunnel summary
'VPN-TO-BR' 203.0.113.2:0  selectors(total,up): 1/1  rx(pkt,err): ...  tx(pkt,err): ...
```

Desde `PC-HQ`, `ping 10.2.0.10` debe completarse con éxito confirmando el cifrado y descifrado bidireccional.
