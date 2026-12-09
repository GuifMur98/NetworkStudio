# Solución Completa — FortiGate: despliegue, ruta estática y política NAT

## Configuración por Dispositivo

### FGT1 (FortiOS)

```fortios
config system interface
    edit "port1"
        set mode static
        set ip 203.0.113.2 255.255.255.252
        set allowaccess ping https ssh
    next
    edit "port2"
        set mode static
        set ip 172.16.10.1 255.255.255.0
        set allowaccess ping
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
        set name "LAN-TO-WAN"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
        set nat enable
    next
end
```

### ISP-R1 (Cisco IOS)

```cisco
configure terminal
interface GigabitEthernet0/0
 ip address 203.0.113.1 255.255.255.252
 no shutdown
interface Loopback0
 ip address 8.8.8.8 255.255.255.255
end
```

### PC1 (VPCS)

```text
ip 172.16.10.10/24 172.16.10.1
```

## Explicación Técnica

Para que un host de la LAN (`PC1`) acceda a redes externas simuladas por `ISP-R1` (`8.8.8.8/32`), deben concurrir tres elementos en `FGT1`: interfaces correctamente direccionadas, enrutamiento hacia el siguiente salto y autorización con traducción de direcciones. La ruta estática `0.0.0.0/0` hacia `203.0.113.1` por `port1` permite al motor de reenvío determinar la interfaz de salida antes de evaluar las políticas.

A continuación, la política `LAN-TO-WAN` de `port2` a `port1` anula el bloqueo implícito por defecto y activa `set nat enable` (PAT/Overload sobre la IP de `port1`, `203.0.113.2`). De este modo, `ISP-R1` recibe paquetes con origen `203.0.113.2`, que pertenece a su enlace directamente conectado `Gi0/0`, garantizando la simetría de retorno sin requerir rutas hacia la red privada `172.16.10.0/24`.

## Verificación Esperada

```text
FGT1 # show router static
config router static
    edit 1
        set gateway 203.0.113.1
        set device "port1"
    next
end

FGT1 # show firewall policy
config firewall policy
    edit 1
        set name "LAN-TO-WAN"
        set srcintf "port2"
        set dstintf "port1"
        set action accept
        ...
        set nat enable
    next
end

ISP-R1# show ip interface brief
GigabitEthernet0/0     203.0.113.1     YES manual up                    up
Loopback0              8.8.8.8         YES manual up                    up
```

Desde `PC1`, `ping 8.8.8.8` debe responder sin pérdida de paquetes y `get system session list` en `FGT1` mostrará la sesión ICMP con traducción SNAT hacia `203.0.113.2`.
