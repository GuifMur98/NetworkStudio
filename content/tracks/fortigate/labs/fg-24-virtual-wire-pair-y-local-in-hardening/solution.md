# Solución Completa — Virtual Wire Pair Inline L2 y Hardening con Local-In Policies

## Configuración por Dispositivo

### FGT1 (FortiOS)

```text
config system interface
    edit "port1"
        set mode static
        set ip 10.99.24.2 255.255.255.0
        set allowaccess ping https ssh
    next
    edit "port2"
        set mode static
        set ip 0.0.0.0 0.0.0.0
    next
    edit "port3"
        set mode static
        set ip 0.0.0.0 0.0.0.0
    next
end

config system virtual-wire-pair
    edit "VWP-INLINE"
        set member "port2" "port3"
        set wildcard-vlan enable
    next
end

config firewall policy
    edit 1
        set name "VWP-IPS-INLINE"
        set srcintf "port2" "port3"
        set dstintf "port3" "port2"
        set srcaddr "all"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
        set utm-status enable
        set ssl-ssh-profile "certificate-inspection"
        set ips-sensor "default"
        set logtraffic all
    next
end

config firewall address
    edit "NET-NOC"
        set subnet 10.99.24.0 255.255.255.0
    next
end

config firewall local-in-policy
    edit 1
        set intf "port1"
        set srcaddr "NET-NOC"
        set dstaddr "all"
        set service "HTTPS" "SSH"
        set schedule "always"
        set action accept
        set comments "Permitir gestion NOC"
    next
    edit 2
        set intf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set service "HTTPS" "SSH"
        set schedule "always"
        set action deny
        set comments "Bloquear resto de HTTPS/SSH"
    next
end
```

### R-WAN (Cisco IOS)

```text
configure terminal
interface GigabitEthernet0/0
 ip address 192.168.24.1 255.255.255.0
 no shutdown
interface GigabitEthernet0/1
 ip address 10.99.24.1 255.255.255.0
 no shutdown
end
```

### SW-LAN (Cisco IOSv-L2)

```text
configure terminal
interface range GigabitEthernet0/0 - 1
 switchport mode access
 no shutdown
end
```

### PC1 (VPCS)

```text
ip 192.168.24.10/24 192.168.24.1
```

## Explicación Técnica

El diseño desacopla el plano de datos L2 transparente del plano de gestión OOB. En el plano de datos, `port2` y `port3` no poseen direccionamiento IP y quedan vinculados mediante `VWP-INLINE`, actuando como un cable lógico inspeccionado entre `R-WAN` (`192.168.24.1/24`) y `SW-LAN`/`PC1` (`192.168.24.10/24`). La política `VWP-IPS-INLINE` dentro de `config firewall policy` permite el flujo bidireccional sin NAT y aplica inspección `ips-sensor "default"` con `certificate-inspection` de forma totalmente invisible para la subred `192.168.24.0/24`. En el plano de control sobre `port1`, `config firewall local-in-policy` intercepta conexiones destinadas al propio `FGT1`: la regla 1 acepta `HTTPS` y `SSH` exclusivamente desde `NET-NOC` (`10.99.24.0/24`), mientras que la regla 2 descarta cualquier otro origen antes de que alcance los demonios administrativos locales.

## Verificación Esperada

```text
FGT1 # show system virtual-wire-pair
config system virtual-wire-pair
    edit "VWP-INLINE"
        set member "port2" "port3"
        set wildcard-vlan enable
    next
end

FGT1 # show firewall local-in-policy
config firewall local-in-policy
    edit 1
        set intf "port1"
        set srcaddr "NET-NOC"
        set dstaddr "all"
        set action accept
        set service "HTTPS" "SSH"
        set schedule "always"
    next
    edit 2
        set intf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set service "HTTPS" "SSH"
        set schedule "always"
        set action deny
    next
end
```

Desde `PC1`, `ping 192.168.24.1` debe responder con éxito a través del enlace transparente `port3 <-> port2`.
