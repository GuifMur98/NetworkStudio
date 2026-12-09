# Solución Completa — FortiGate: conoce la interfaz y acceso CLI/GUI

## Configuración por Dispositivo

### FGT1 (FortiOS)

```fortios
config system global
    set hostname FGT1-CORE
end

config system interface
    edit "port1"
        set mode static
        set ip 10.0.12.1 255.255.255.252
        set allowaccess ping https ssh http
        set alias "WAN"
    next
    edit "port2"
        set mode static
        set ip 192.168.10.1 255.255.255.0
        set allowaccess ping
        set alias "LAN"
    next
end
```

### ISP-R1 (Cisco IOS)

```cisco
configure terminal
interface GigabitEthernet0/0
 ip address 10.0.12.2 255.255.255.252
 no shutdown
end
```

### PC1 (VPCS)

```text
ip 192.168.10.10/24 192.168.10.1
```

## Explicación Técnica

La configuración sigue la jerarquía nativa de FortiOS: primero se accede al objeto global `config system global` para asignar el identificador `FGT1-CORE`, lo cual actualiza el prompt de consola y facilita la identificación del nodo en logs y sesiones remotas. Posteriormente, dentro de la tabla `config system interface`, cada puerto físico (`port1` y `port2`) se edita de forma independiente cerrando su bloque con `next` antes de finalizar con `end`.

En FortiGate, la conectividad administrativa hacia las IP propias del firewall depende del parámetro `allowaccess` en cada interfaz (tráfico *local-in*), no de las políticas de reenvío (`firewall policy`). Al habilitar `ping https ssh http` en `port1` y `ping` en `port2`, se permite la gestión y prueba de alcance sobre el enlace punto a punto `/30` hacia `ISP-R1` y la verificación de puerta de enlace desde `PC1` en la LAN `192.168.10.0/24`.

## Verificación Esperada

```text
FGT1-CORE # get system global
hostname            : FGT1-CORE

FGT1-CORE # show system interface port1
config system interface
    edit "port1"
        set ip 10.0.12.1 255.255.255.252
        set allowaccess ping https ssh http
    next
end

FGT1-CORE # show system interface port2
config system interface
    edit "port2"
        set ip 192.168.10.1 255.255.255.0
        set allowaccess ping
    next
end
```

Además, `get system status` confirma la versión de FortiOS, el número de serie y la licencia de evaluación activa, mientras que `execute ping 10.0.12.2` y `execute ping 192.168.10.10` validan la conectividad directa L2/L3 en ambas interfaces.
