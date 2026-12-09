# Solución Completa — VDOMs Multi-Tenancy, Enlaces Inter-VDOM y Enrutamiento por Dominio

## Configuración por Dispositivo

### FGT1 (FortiOS — Global y VDOMs)

```text
config system global
    set vdom-mode multi-vdom
end

! Tras volver a iniciar sesión en consola:
config vdom
    edit CLIENTES
    next
end

config global
    config system vdom-link
        edit "vlink-cli"
        next
    end
    config system interface
        edit "port1"
            set vdom "root"
            set ip 10.10.23.2 255.255.255.252
            set allowaccess ping https ssh
        next
        edit "port2"
            set vdom "CLIENTES"
            set ip 192.168.23.1 255.255.255.0
            set allowaccess ping
        next
        edit "vlink-cli0"
            set vdom "root"
            set ip 172.16.23.1 255.255.255.252
            set allowaccess ping
        next
        edit "vlink-cli1"
            set vdom "CLIENTES"
            set ip 172.16.23.2 255.255.255.252
            set allowaccess ping
        next
    end
    config system vdom-property
        edit "CLIENTES"
            set session 50000 5000
        next
    end
end

config vdom
    edit CLIENTES
        config router static
            edit 1
                set dst 0.0.0.0 0.0.0.0
                set gateway 172.16.23.1
                set device "vlink-cli1"
            next
        end
        config firewall policy
            edit 1
                set name "CLIENTES-TO-ROOT"
                set srcintf "port2"
                set dstintf "vlink-cli1"
                set srcaddr "all"
                set dstaddr "all"
                set action accept
                set schedule "always"
                set service "ALL"
                set logtraffic all
            next
        end
    next
    edit root
        config router static
            edit 1
                set dst 0.0.0.0 0.0.0.0
                set gateway 10.10.23.1
                set device "port1"
            next
            edit 2
                set dst 192.168.23.0 255.255.255.0
                set gateway 172.16.23.2
                set device "vlink-cli0"
            next
        end
        config firewall policy
            edit 1
                set name "ROOT-TRANSIT-CORE"
                set srcintf "vlink-cli0"
                set dstintf "port1"
                set srcaddr "all"
                set dstaddr "all"
                set action accept
                set schedule "always"
                set service "ALL"
                set logtraffic all
            next
        end
    next
end
```

### R-CORE (Cisco IOS)

```text
configure terminal
interface GigabitEthernet0/0
 ip address 10.10.23.1 255.255.255.252
 no shutdown
interface Loopback0
 ip address 10.255.23.1 255.255.255.255
ip route 192.168.23.0 255.255.255.0 10.10.23.2
end
```

### PC-CLI (VPCS)

```text
ip 192.168.23.10/24 192.168.23.1
```

## Explicación Técnica

Al habilitar `set vdom-mode multi-vdom`, FortiOS divide el equipo en contextos de enrutamiento y seguridad completamente independientes. El enlace interno `vlink-cli` crea automáticamente el par de interfaces virtuales `vlink-cli0` y `vlink-cli1`. Asignando cada extremo a un VDOM distinto con el prefijo `172.16.23.0/30`, un paquete originado en `PC-CLI` (`192.168.23.10`) es evaluado primero por la tabla de rutas y política stateful del VDOM `CLIENTES` (`port2 -> vlink-cli1`). Al cruzar el enlace interno hacia `root`, `FGT1` vuelve a realizar una búsqueda FIB y evaluación stateful en el VDOM `root` (`vlink-cli0 -> port1`) antes de entregar el paquete a `R-CORE`. Gracias a las rutas de retorno hacia `192.168.23.0/24` tanto en `R-CORE` como en `root`, no es necesario aplicar NAT entre dominios internos.

## Verificación Esperada

```text
FGT1 (global) # get system global | grep vdom-mode
vdom-mode           : multi-vdom

FGT1 (global) # diagnose sys vd list
name=root/root index=0 enabled ...
name=CLIENTES/CLIENTES index=1 enabled ...

FGT1 (CLIENTES) # get router info routing-table all
S*      0.0.0.0/0 [10/0] via 172.16.23.1, vlink-cli1
C       172.16.23.0/30 is directly connected, vlink-cli1
C       192.168.23.0/24 is directly connected, port2
```

Desde `PC-CLI`, ejecutar `ping 10.255.23.1` debe responder con éxito confirmando el cruce completo `CLIENTES -> vlink-cli -> root -> R-CORE`.
