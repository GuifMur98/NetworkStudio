# Solución — FortiGate 7.x: firewall y perfiles de seguridad UTM

## Configuración completa

### FGT1 (`fortigate`)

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
        set ip 10.20.20.1 255.255.255.0
        set allowaccess ping https ssh
        set role lan
    next
end

config router static
    edit 1
        set dst 0.0.0.0 0.0.0.0
        set gateway 203.0.113.1
        set device "port1"
    next
end

config firewall policy
    edit 1
        set name "SEC-UTM-OUT"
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
        set application-list "default"
        set logtraffic all
        set nat enable
    next
end
```

### ISP-R1 (`vios-l3`)

```cisco
enable
configure terminal
hostname ISP-R1
interface GigabitEthernet0/0
 ip address 203.0.113.1 255.255.255.252
 no shutdown
exit
end
write memory
```

### PC1 (`vpcs`)

```text
ip 10.20.20.10/24 10.20.20.1
```

## Explicación técnica

Esta configuración implementa defensa en profundidad de capa 7 (*Next-Generation Firewall*) sobre `FGT1`. Primero se establecen los enlaces WAN (`port1`, `203.0.113.2/30`) y LAN (`port2`, `10.20.20.1/24`) junto a la ruta por defecto hacia `ISP-R1`. En la política `SEC-UTM-OUT`, además de habilitar `nat enable` para traducir el rango `10.20.20.0/24`, se activa `utm-status enable` para someter el flujo saliente a motores de inspección paralela: el `ips-sensor "default"` detiene exploits conocidos y anomalías de protocolo, `av-profile "default"` analiza transferencias en busca de malware, `webfilter-profile` y `application-list` controlan categorías web/L7 y `logtraffic all` registra cada sesión completa para auditoría.

## Verificación esperada

```text
FGT1 # show firewall policy
config firewall policy
    edit 1
        set name "SEC-UTM-OUT"
        set srcintf "port2"
        set dstintf "port1"
        set action accept
        set schedule "always"
        set service "ALL"
        set utm-status enable
        set ssl-ssh-profile "certificate-inspection"
        set av-profile "default"
        set webfilter-profile "default"
        set ips-sensor "default"
        set application-list "default"
        set logtraffic all
        set nat enable
    next
end
```
