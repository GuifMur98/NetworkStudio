# Solución Completa — FortiGate 7.x: firewall, logging y perfiles de seguridad

## Configuración por Dispositivo

### FGT1 (FortiOS)

```fortios
config system interface
    edit "port1"
        set mode static
        set ip 198.51.100.2 255.255.255.252
        set allowaccess ping https ssh
    next
    edit "port2"
        set mode static
        set ip 10.20.20.1 255.255.255.0
        set allowaccess ping
    next
end

config router static
    edit 1
        set dst 0.0.0.0 0.0.0.0
        set gateway 198.51.100.1
        set device "port1"
    next
end

config firewall policy
    edit 1
        set name "BLOCK-TELNET"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set action deny
        set schedule "always"
        set service "TELNET"
        set logtraffic all
    next
    edit 2
        set name "LAN-SECURE-OUT"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
        set utm-status enable
        set ssl-ssh-profile "certificate-inspection"
        set av-profile "default"
        set webfilter-profile "default"
        set ips-sensor "default"
        set logtraffic all
        set nat enable
    next
end
```

### ISP-R1 (Cisco IOS)

```cisco
configure terminal
interface GigabitEthernet0/0
 ip address 198.51.100.1 255.255.255.252
 no shutdown
end
```

### PC1 (VPCS)

```text
ip 10.20.20.10/24 10.20.20.1
```

## Explicación Técnica

Las políticas de firewall en FortiGate se evalúan secuencialmente de arriba hacia abajo (*top-down, first-match*). Por ello, la regla `BLOCK-TELNET` (`edit 1`) debe preceder a `LAN-SECURE-OUT` (`edit 2`): de este modo, cualquier intento TCP/23 desde la LAN `10.20.20.0/24` hacia Internet se descarta de inmediato y genera un evento de auditoría gracias a `set logtraffic all`.

El resto de servicios permitidos alcanza la política `edit 2`, donde `set utm-status enable` activa la inspección NGFW/UTM en el motor de seguridad. La combinación de `av-profile "default"`, `webfilter-profile "default"` e `ips-sensor "default"` aplica protección contra malware, filtrado de categorías web y firmas de prevención de intrusiones, mientras `set nat enable` traduce la subred interna hacia `198.51.100.2` y `set logtraffic all` registra tanto las sesiones aceptadas como las alertas de inspección.

## Verificación Esperada

```text
FGT1 # show system interface port1
config system interface
    edit "port1"
        set ip 198.51.100.2 255.255.255.252
        set allowaccess ping https ssh
    next
end

FGT1 # show firewall policy
config firewall policy
    edit 1
        set name "BLOCK-TELNET"
        set action deny
        set service "TELNET"
        set logtraffic all
    next
    edit 2
        set name "LAN-SECURE-OUT"
        set utm-status enable
        set av-profile "default"
        set webfilter-profile "default"
        set ips-sensor "default"
        set logtraffic all
        set nat enable
    next
end
```
