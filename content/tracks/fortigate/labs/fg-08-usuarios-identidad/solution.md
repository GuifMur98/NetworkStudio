# Solución Completa — FortiGate: usuarios locales y políticas por identidad

## Configuración por Dispositivo

### FGT1 (FortiOS)

```fortios
config system interface
    edit "port1"
        set mode static
        set ip 10.80.1.1 255.255.255.252
        set allowaccess ping https ssh
    next
    edit "port2"
        set mode static
        set ip 192.168.80.1 255.255.255.0
        set allowaccess ping
    next
end

config router static
    edit 1
        set dst 0.0.0.0 0.0.0.0
        set gateway 10.80.1.2
        set device "port1"
    next
end

config user local
    edit "ing_redes"
        set type password
        set passwd CiscoLab2025!
    next
    edit "auditor"
        set type password
        set passwd AuditLab2025!
    next
end

config user group
    edit "GRP-TI"
        set member "ing_redes" "auditor"
    next
end

config firewall policy
    edit 1
        set name "AUTH-USERS-OUT"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set groups "GRP-TI"
        set action accept
        set schedule "always"
        set service "HTTP" "HTTPS"
        set nat enable
    next
end
```

### ISP-R1 (Cisco IOS)

```cisco
configure terminal
interface GigabitEthernet0/0
 ip address 10.80.1.2 255.255.255.252
 no shutdown
end
```

### PC1 (VPCS)

```text
ip 192.168.80.10/24 192.168.80.1
```

## Explicación Técnica

Las políticas basadas en identidad permiten ir más allá del filtrado por IP de origen aplicando control de acceso por usuario bajo el principio Zero Trust. Primero se definen las credenciales locales `ing_redes` y `auditor` en `config user local` (FortiOS cifra automáticamente la contraseña al guardar la configuración) y luego se consolidan en el grupo de firewall `GRP-TI` dentro de `config user group`.

Al incorporar `set groups "GRP-TI"` en la política `AUTH-USERS-OUT`, el flujo desde `port2` hacia `port1` no se autoriza de forma anónima: cualquier cliente en `192.168.80.0/24` que solicite tráfico `HTTP` o `HTTPS` deberá autenticarse contra el portal cautivo de FortiGate. Una vez validado el usuario, la sesión de identidad queda registrada en la caché de autenticación y el tráfico sale traducido por NAT hacia `ISP-R1`.

## Verificación Esperada

```text
FGT1 # show user local
config user local
    edit "ing_redes"
        set type password
        set passwd ENC ...
    next
    edit "auditor"
        set type password
        set passwd ENC ...
    next
end

FGT1 # show user group
config user group
    edit "GRP-TI"
        set member "ing_redes" "auditor"
    next
end

FGT1 # show firewall policy
config firewall policy
    edit 1
        set name "AUTH-USERS-OUT"
        set groups "GRP-TI"
        set nat enable
    next
end
```
