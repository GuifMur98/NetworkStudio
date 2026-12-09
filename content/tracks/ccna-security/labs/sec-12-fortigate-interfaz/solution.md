# Solución — FortiGate: conoce la interfaz y acceso seguro

## Configuración completa

### FGT1 (`fortigate`)

```fortios
config system global
    set hostname "FGT-SEC"
end

config system interface
    edit "port1"
        set mode static
        set ip 10.0.12.1 255.255.255.252
        set allowaccess ping
        set role wan
    next
    edit "port2"
        set mode static
        set ip 192.168.10.1 255.255.255.0
        set allowaccess ping https ssh
        set role lan
    next
end

config router static
    edit 1
        set dst 0.0.0.0 0.0.0.0
        set gateway 10.0.12.2
        set device "port1"
    next
end
```

### ISP-R1 (`vios-l3`)

```cisco
enable
configure terminal
hostname ISP-R1
interface GigabitEthernet0/0
 ip address 10.0.12.2 255.255.255.252
 no shutdown
exit
end
write memory
```

### PC1 (`vpcs`)

```text
ip 192.168.10.10/24 192.168.10.1
```

## Explicación técnica

El aprovisionamiento seguro de un NGFW FortiGate comienza por la segregación de su plano de administración. Asignar `set role wan` y limitar `set allowaccess ping` en `port1` garantiza que ni el portal web ni el servicio SSH queden expuestos en la interfaz pública `10.0.12.1/30`, eliminando por completo protocolos en texto claro (`http`, `telnet`) o servicios de gestión innecesarios (`fgfm`). En contraste, `port2` (`192.168.10.1/24`, rol `lan`) habilita únicamente `ping https ssh`, de modo que solo las estaciones de la red interna como `PC1` puedan administrar `FGT-SEC` mediante canales cifrados TLS/SSH. La ruta estática por defecto hacia `10.0.12.2` asegura la salida hacia el router del proveedor `ISP-R1`.

## Verificación esperada

```text
FGT-SEC # get system global
hostname            : FGT-SEC
...

FGT-SEC # show system interface port2
config system interface
    edit "port2"
        set vdom "root"
        set ip 192.168.10.1 255.255.255.0
        set allowaccess ping https ssh
        set type physical
        set role lan
    next
end
```
