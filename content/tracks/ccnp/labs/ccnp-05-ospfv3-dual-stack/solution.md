# Solución — OSPFv3 Address-Family Dual-Stack (IPv4 + IPv6)

## R1

```cisco
enable
configure terminal
hostname R1
ipv6 unicast-routing
!
interface Loopback0
 ip address 10.5.1.1 255.255.255.252
 ipv6 address 2001:db8:5::1/128
 ospfv3 network point-to-point
 ospfv3 1 ipv4 area 0
 ospfv3 1 ipv6 area 0
!
interface GigabitEthernet0/0
 description Enlace dual-stack hacia R2
 ip address 10.5.12.1 255.255.255.252
 ipv6 address 2001:db8:5:12::1/64
 ospfv3 network point-to-point
 ospfv3 1 ipv4 area 0
 ospfv3 1 ipv6 area 0
 no shutdown
!
interface GigabitEthernet0/1
 description Enlace dual-stack hacia R3
 ip address 10.5.13.1 255.255.255.252
 ipv6 address 2001:db8:5:13::1/64
 ospfv3 network point-to-point
 ospfv3 1 ipv4 area 0
 ospfv3 1 ipv6 area 0
 no shutdown
!
router ospfv3 1
 router-id 10.5.1.1
 !
 address-family ipv4 unicast
 exit-address-family
 !
 address-family ipv6 unicast
 exit-address-family
!
end
copy running-config startup-config
```

## R2

```cisco
enable
configure terminal
hostname R2
ipv6 unicast-routing
!
interface Loopback0
 ip address 10.5.2.1 255.255.255.252
 ipv6 address 2001:db8:5::2/128
 ospfv3 network point-to-point
 ospfv3 1 ipv4 area 0
 ospfv3 1 ipv6 area 0
!
interface GigabitEthernet0/0
 description Enlace dual-stack hacia R1
 ip address 10.5.12.2 255.255.255.252
 ipv6 address 2001:db8:5:12::2/64
 ospfv3 network point-to-point
 ospfv3 1 ipv4 area 0
 ospfv3 1 ipv6 area 0
 no shutdown
!
interface GigabitEthernet0/1
 description Enlace dual-stack hacia R3
 ip address 10.5.23.1 255.255.255.252
 ipv6 address 2001:db8:5:23::1/64
 ospfv3 network point-to-point
 ospfv3 1 ipv4 area 0
 ospfv3 1 ipv6 area 0
 no shutdown
!
router ospfv3 1
 router-id 10.5.2.1
 !
 address-family ipv4 unicast
 exit-address-family
 !
 address-family ipv6 unicast
 exit-address-family
!
end
copy running-config startup-config
```

## R3

```cisco
enable
configure terminal
hostname R3
ipv6 unicast-routing
!
interface Loopback0
 ip address 10.5.3.1 255.255.255.252
 ipv6 address 2001:db8:5::3/128
 ospfv3 network point-to-point
 ospfv3 1 ipv4 area 0
 ospfv3 1 ipv6 area 0
!
interface GigabitEthernet0/0
 description Enlace dual-stack hacia R2
 ip address 10.5.23.2 255.255.255.252
 ipv6 address 2001:db8:5:23::2/64
 ospfv3 network point-to-point
 ospfv3 1 ipv4 area 0
 ospfv3 1 ipv6 area 0
 no shutdown
!
interface GigabitEthernet0/1
 description Enlace dual-stack hacia R1
 ip address 10.5.13.2 255.255.255.252
 ipv6 address 2001:db8:5:13::2/64
 ospfv3 network point-to-point
 ospfv3 1 ipv4 area 0
 ospfv3 1 ipv6 area 0
 no shutdown
!
router ospfv3 1
 router-id 10.5.3.1
 !
 address-family ipv4 unicast
 exit-address-family
 !
 address-family ipv6 unicast
 exit-address-family
!
end
copy running-config startup-config
```

## Explicación técnica y verificación

La configuración emplea **OSPFv3 con Address-Families** (RFC 5838) mediante `router ospfv3 1`, definiendo explícitamente las subsecciones `address-family ipv4 unicast` y `address-family ipv6 unicast`. Aunque ambos protocolos comparten un único proceso en el router, OSPFv3 mantiene topologías y bases de datos LSDB separadas usando distintos valores de `Instance ID` en la cabecera OSPFv3 (`0` para IPv6, `64` para IPv4), y utiliza las direcciones IPv6 Link-Local (`FE80::/10`) como origen y siguiente salto de protocolo en los enlaces Ethernet.

La opción `ospfv3 network point-to-point` en las interfaces `Gi0/0`, `Gi0/1` y `Loopback0` evita elecciones innecesarias de DR/BDR en enlaces de dos nodos y asegura que `Loopback0` anuncie su prefijo IPv4 `/30` completo en lugar de un `/32` sintético.

```text
R1# show ospfv3
 OSPFv3 1 address-family ipv4 (router-id 10.5.1.1)
 Routing Process "ospfv3 1" with ID 10.5.1.1
 ...
 OSPFv3 1 address-family ipv6 (router-id 10.5.1.1)
 Routing Process "ospfv3 1" with ID 10.5.1.1

R1# show ospfv3 neighbor
          OSPFv3 1 address-family ipv4 (router-id 10.5.1.1)
Neighbor ID     Pri   State           Dead Time   Interface ID    Interface
10.5.2.1          0   FULL/  -        00:00:34    2               GigabitEthernet0/0
10.5.3.1          0   FULL/  -        00:00:36    3               GigabitEthernet0/1

          OSPFv3 1 address-family ipv6 (router-id 10.5.1.1)
Neighbor ID     Pri   State           Dead Time   Interface ID    Interface
10.5.2.1          0   FULL/  -        00:00:34    2               GigabitEthernet0/0
10.5.3.1          0   FULL/  -        00:00:36    3               GigabitEthernet0/1
```
