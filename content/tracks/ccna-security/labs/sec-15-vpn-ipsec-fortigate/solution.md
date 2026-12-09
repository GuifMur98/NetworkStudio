# Solución — FortiGate: VPN IPsec sitio a sitio cifrado

## Configuración completa

### FGT-HQ (`fortigate` — Sede Central)

```fortios
config system interface
    edit "port1"
        set mode static
        set ip 203.0.113.1 255.255.255.252
        set allowaccess ping
        set role wan
    next
    edit "port2"
        set mode static
        set ip 10.1.0.1 255.255.255.0
        set allowaccess ping https ssh
        set role lan
    next
end

config vpn ipsec phase1-interface
    edit "S2S-SEC"
        set interface "port1"
        set ike-version 2
        set peertype any
        set net-device disable
        set proposal aes256-sha256
        set dhgrp 14
        set remote-gw 203.0.113.2
        set psksecret SecTunnel2025!
    next
end

config vpn ipsec phase2-interface
    edit "S2S-SEC-P2"
        set phase1name "S2S-SEC"
        set proposal aes256-sha256
        set dhgrp 14
        set src-subnet 10.1.0.0 255.255.255.0
        set dst-subnet 10.2.0.0 255.255.255.0
    next
end

config router static
    edit 1
        set dst 10.2.0.0 255.255.255.0
        set device "S2S-SEC"
    next
end

config firewall address
    edit "LAN-HQ"
        set subnet 10.1.0.0 255.255.255.0
    next
    edit "LAN-BR"
        set subnet 10.2.0.0 255.255.255.0
    next
end

config firewall policy
    edit 1
        set name "HQ-TO-BR"
        set srcintf "port2"
        set dstintf "S2S-SEC"
        set srcaddr "LAN-HQ"
        set dstaddr "LAN-BR"
        set action accept
        set schedule "always"
        set service "ALL"
        set logtraffic all
    next
    edit 2
        set name "BR-TO-HQ"
        set srcintf "S2S-SEC"
        set dstintf "port2"
        set srcaddr "LAN-BR"
        set dstaddr "LAN-HQ"
        set action accept
        set schedule "always"
        set service "ALL"
        set logtraffic all
    next
end
```

### FGT-BR (`fortigate` — Sucursal)

```fortios
config system interface
    edit "port1"
        set mode static
        set ip 203.0.113.2 255.255.255.252
        set allowaccess ping
        set role wan
    next
    edit "port2"
        set mode static
        set ip 10.2.0.1 255.255.255.0
        set allowaccess ping https ssh
        set role lan
    next
end

config vpn ipsec phase1-interface
    edit "S2S-SEC"
        set interface "port1"
        set ike-version 2
        set peertype any
        set net-device disable
        set proposal aes256-sha256
        set dhgrp 14
        set remote-gw 203.0.113.1
        set psksecret SecTunnel2025!
    next
end

config vpn ipsec phase2-interface
    edit "S2S-SEC-P2"
        set phase1name "S2S-SEC"
        set proposal aes256-sha256
        set dhgrp 14
        set src-subnet 10.2.0.0 255.255.255.0
        set dst-subnet 10.1.0.0 255.255.255.0
    next
end

config router static
    edit 1
        set dst 10.1.0.0 255.255.255.0
        set device "S2S-SEC"
    next
end

config firewall address
    edit "LAN-BR"
        set subnet 10.2.0.0 255.255.255.0
    next
    edit "LAN-HQ"
        set subnet 10.1.0.0 255.255.255.0
    next
end

config firewall policy
    edit 1
        set name "BR-TO-HQ"
        set srcintf "port2"
        set dstintf "S2S-SEC"
        set srcaddr "LAN-BR"
        set dstaddr "LAN-HQ"
        set action accept
        set schedule "always"
        set service "ALL"
        set logtraffic all
    next
    edit 2
        set name "HQ-TO-BR"
        set srcintf "S2S-SEC"
        set dstintf "port2"
        set srcaddr "LAN-HQ"
        set dstaddr "LAN-BR"
        set action accept
        set schedule "always"
        set service "ALL"
        set logtraffic all
    next
end
```

## Explicación técnica

En una VPN IPsec *Route-Based* en FortiOS, `phase1-interface` crea automáticamente la interfaz virtual `S2S-SEC` sobre `port1`, empleando IKEv2 con cifrado `aes256-sha256`, grupo Diffie-Hellman `14` y clave compartida idéntica en `FGT-HQ` y `FGT-BR`. A continuación, `phase2-interface` define de manera especular los selectores de red (`10.1.0.0/24` y `10.2.0.0/24`) para negociar las SAs ESP. Para que el tráfico entre las sedes ingrese al túnel, no basta con declarar la VPN: FortiGate exige una **ruta estática** apuntando la subred remota al dispositivo `S2S-SEC` y **políticas de firewall explícitas** (`port2` ↔ `S2S-SEC`, sin NAT) que permitan el flujo bidireccional con registro de auditoría.

## Verificación esperada

```text
FGT-HQ # show vpn ipsec phase1-interface
config vpn ipsec phase1-interface
    edit "S2S-SEC"
        set interface "port1"
        set ike-version 2
        set peertype any
        set net-device disable
        set proposal aes256-sha256
        set dhgrp 14
        set remote-gw 203.0.113.2
        set psksecret ENC ...
    next
end

FGT-BR # show vpn ipsec phase1-interface
config vpn ipsec phase1-interface
    edit "S2S-SEC"
        set interface "port1"
        set ike-version 2
        set peertype any
        set net-device disable
        set proposal aes256-sha256
        set dhgrp 14
        set remote-gw 203.0.113.1
        set psksecret ENC ...
    next
end
```
