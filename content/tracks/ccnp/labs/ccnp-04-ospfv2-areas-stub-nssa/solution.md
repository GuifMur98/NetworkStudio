# Solución — OSPFv2 y OSPFv3: áreas Stub, NSSA, resúmenes y filtros

## R1 (Router interno Area 10 Stub)

```cisco
enable
configure terminal
hostname R1
!
interface Loopback0
 ip address 10.4.1.1 255.255.255.252
 ip ospf network point-to-point
!
interface Loopback1
 ip address 10.10.1.1 255.255.255.0
 ip ospf network point-to-point
!
interface Loopback2
 ip address 10.10.2.1 255.255.255.0
 ip ospf network point-to-point
!
interface GigabitEthernet0/0
 description Enlace OSPF Area 10 hacia ABR R2
 ip address 10.4.12.1 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 shutdown
!
router ospf 1
 router-id 10.4.1.1
 area 10 stub
 network 10.4.1.0 0.0.0.3 area 10
 network 10.4.12.0 0.0.0.3 area 10
 network 10.10.1.0 0.0.0.255 area 10
 network 10.10.2.0 0.0.0.255 area 10
!
end
copy running-config startup-config
```

## R2 (ABR entre Area 10 Totally Stubby y Area 0)

```cisco
enable
configure terminal
hostname R2
!
interface Loopback0
 ip address 10.4.2.1 255.255.255.252
 ip ospf network point-to-point
!
interface GigabitEthernet0/0
 description Enlace OSPF Area 10 hacia R1
 ip address 10.4.12.2 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 description Enlace OSPF Area 0 hacia R3
 ip address 10.4.23.1 255.255.255.252
 no shutdown
!
ip prefix-list PL-FILTER-A10 seq 10 deny 10.4.1.0/30
ip prefix-list PL-FILTER-A10 seq 20 permit 0.0.0.0/0 le 32
!
router ospf 1
 router-id 10.4.2.1
 area 10 stub no-summary
 area 10 range 10.10.0.0 255.255.0.0
 area 10 filter-list prefix PL-FILTER-A10 out
 network 10.4.2.0 0.0.0.3 area 0
 network 10.4.23.0 0.0.0.3 area 0
 network 10.4.12.0 0.0.0.3 area 10
!
end
copy running-config startup-config
```

## R3 (ABR Area 0 / Area 20 NSSA y ASBR)

```cisco
enable
configure terminal
hostname R3
!
interface Loopback0
 ip address 10.4.3.1 255.255.255.252
 ip ospf network point-to-point
!
interface Loopback1
 description Red en Area 20 NSSA
 ip address 10.20.1.1 255.255.255.0
 ip ospf network point-to-point
!
interface Loopback2
 description Red externa redistribuida en NSSA
 ip address 172.16.20.1 255.255.255.0
!
interface GigabitEthernet0/0
 description Enlace OSPF Area 0 hacia R2
 ip address 10.4.23.2 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 shutdown
!
ip prefix-list PL-EXT-NSSA seq 10 permit 172.16.20.0/24
!
route-map RM-REDIST-LO2 permit 10
 match ip address prefix-list PL-EXT-NSSA
!
router ospf 1
 router-id 10.4.3.1
 area 20 nssa
 redistribute connected subnets route-map RM-REDIST-LO2
 network 10.4.3.0 0.0.0.3 area 0
 network 10.4.23.0 0.0.0.3 area 0
 network 10.20.1.0 0.0.0.255 area 20
!
end
copy running-config startup-config
```

## Explicación técnica y verificación

En este diseño OSPF jerárquico, `R2` actúa como ABR con `area 10 stub no-summary`. Esta directiva suprime los LSA Tipo 3, 4 y 5 hacia `R1` y los reemplaza por un único LSA Tipo 3 para `0.0.0.0/0`, minimizando el consumo de memoria y recálculo SPF en el router interno. En dirección contraria (desde `Area 10` hacia `Area 0`), `area 10 range 10.10.0.0 255.255.0.0` condensa las subredes `10.10.1.0/24` y `10.10.2.0/24` en un solo resumen interárea, mientras `area 10 filter-list prefix PL-FILTER-A10 out` impide la propagación del prefijo `10.4.1.0/30` fuera de su área de origen.

Por su parte, `R3` aloja `Area 20` configurada como `nssa` y redistribuye `172.16.20.0/24` mediante `RM-REDIST-LO2`. Al ser un área NSSA, la ruta entra como LSA Tipo 7 en `Area 20` y `R3` (como ABR hacia `Area 0`) la traduce automáticamente a LSA Tipo 5 para que `R2` pueda alcanzarla, mientras `R1` la alcanza mediante su ruta por defecto interárea `0.0.0.0/0`.

```text
R2# show ip ospf
 Routing Process "ospf 1" with ID 10.4.2.1
 ...
    Area BACKBONE(0)
        Number of interfaces in this area is 2
    Area 10
        Number of interfaces in this area is 1
        It is a stub area, no summary LSA
        Area has no authentication

R3# show ip route ospf
O IA  10.10.0.0/16 [110/2] via 10.4.23.1, 00:02:14, GigabitEthernet0/0
O IA  10.4.12.0/30 [110/2] via 10.4.23.1, 00:02:14, GigabitEthernet0/0
```
