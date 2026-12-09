# Solución Completa — Fortinet FortiGate con Cisco IOS (OSPF Área 0)

## Configuración por Dispositivo

### FGT1 (FortiOS)

```fortios
config system interface
    edit "port1"
        set mode static
        set ip 10.10.10.1 255.255.255.252
        set allowaccess ping
    next
    edit "port2"
        set mode static
        set ip 192.168.1.1 255.255.255.0
        set allowaccess ping
    next
end

config router ospf
    set router-id 1.1.1.1
    config area
        edit 0.0.0.0
        next
    end
    config network
        edit 1
            set prefix 10.10.10.0 255.255.255.252
            set area 0.0.0.0
        next
        edit 2
            set prefix 192.168.1.0 255.255.255.0
            set area 0.0.0.0
        next
    end
end

config firewall policy
    edit 1
        set name "CORP-OUT"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
    next
    edit 2
        set name "CORP-IN"
        set srcintf "port1"
        set dstintf "port2"
        set srcaddr "all"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
    next
end
```

### R1 (Cisco IOS)

```cisco
configure terminal
interface GigabitEthernet0/0
 ip address 10.10.10.2 255.255.255.252
 no shutdown
interface Loopback0
 ip address 172.31.1.1 255.255.255.0
router ospf 1
 router-id 2.2.2.2
 network 10.10.10.0 0.0.0.3 area 0
 network 172.31.1.0 0.0.0.255 area 0
end
```

### PC1 (VPCS)

```text
ip 192.168.1.10/24 192.168.1.1
```

## Explicación Técnica

La interoperabilidad OSPFv2 entre FortiOS y Cisco IOS requiere que ambos extremos compartan exactamente los mismos parámetros de área (`0.0.0.0`), máscara de subred en el enlace de tránsito (`10.10.10.0/30`), MTU y temporizadores Hello/Dead (10 s / 40 s por defecto en enlaces Broadcast). Asignar `router-id` manuales (`1.1.1.1` y `2.2.2.2`) estabiliza el proceso de elección de DR/BDR y simplifica la lectura de la LSDB.

Aunque OSPF sincroniza la tabla de rutas dinámicamente, FortiGate sigue inspeccionando todo el tráfico de tránsito en modo stateful. Al definir las políticas bidireccionales `CORP-OUT` y `CORP-IN` sin `nat enable`, se habilita comunicación transparente entre la LAN `192.168.1.0/24` y la red corporativa `172.31.1.0/24` detrás de `R1` conservando las direcciones IP originales en ambos sentidos.

## Verificación Esperada

```text
R1# show ip ospf neighbor
Neighbor ID     Pri   State           Dead Time   Address         Interface
1.1.1.1           1   FULL/DR         00:00:34    10.10.10.1      GigabitEthernet0/0

R1# show ip route ospf
O        192.168.1.0/24 [110/2] via 10.10.10.1, 00:01:12, GigabitEthernet0/0

FGT1 # get router info ospf neighbor
Neighbor ID     Pri   State           Dead Time   Address         Interface
2.2.2.2           1   Full/Backup     00:00:36    10.10.10.2      port1
```

Desde `PC1`, `ping 172.31.1.1` confirmará que tanto las rutas OSPF como las políticas sin NAT están operativas.
