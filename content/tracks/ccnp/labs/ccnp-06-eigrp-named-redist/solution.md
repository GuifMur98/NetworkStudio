# Solución — EIGRP Named Mode y redistribución mutua con OSPF

## R1 (Dominio EIGRP Named Mode)

```cisco
enable
configure terminal
hostname R1
!
interface Loopback0
 ip address 10.6.1.1 255.255.255.252
!
interface Loopback1
 description Red corporativa EIGRP
 ip address 192.168.100.1 255.255.255.0
!
interface GigabitEthernet0/0
 description Enlace EIGRP hacia R2 (ASBR)
 ip address 10.6.12.1 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 shutdown
!
router eigrp CORP
 !
 address-family ipv4 unicast autonomous-system 100
  !
  af-interface Loopback0
   passive-interface
  exit-af-interface
  !
  af-interface Loopback1
   passive-interface
  exit-af-interface
  !
  topology base
  exit-af-topology
  network 10.6.1.0 0.0.0.3
  network 10.6.12.0 0.0.0.3
  network 192.168.100.0 0.0.0.255
  eigrp router-id 10.6.1.1
 exit-address-family
!
end
copy running-config startup-config
```

## R2 (ASBR: Redistribución mutua EIGRP Named Mode <-> OSPF)

```cisco
enable
configure terminal
hostname R2
!
interface Loopback0
 ip address 10.6.2.1 255.255.255.252
!
interface GigabitEthernet0/0
 description Enlace EIGRP hacia R1
 ip address 10.6.12.2 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 description Enlace OSPF Area 0 hacia R3
 ip address 10.6.23.1 255.255.255.252
 no shutdown
!
route-map OSPF-TO-EIGRP deny 10
 match tag 100
!
route-map OSPF-TO-EIGRP permit 20
 set tag 200
!
route-map EIGRP-TO-OSPF deny 10
 match tag 200
!
route-map EIGRP-TO-OSPF permit 20
 set tag 100
!
router eigrp CORP
 !
 address-family ipv4 unicast autonomous-system 100
  !
  af-interface Loopback0
   passive-interface
  exit-af-interface
  !
  topology base
   redistribute ospf 1 metric 10000 100 255 1 1500 route-map OSPF-TO-EIGRP
  exit-af-topology
  network 10.6.2.0 0.0.0.3
  network 10.6.12.0 0.0.0.3
  eigrp router-id 10.6.2.1
 exit-address-family
!
router ospf 1
 router-id 10.6.2.1
 redistribute eigrp 100 subnets route-map EIGRP-TO-OSPF
 network 10.6.23.0 0.0.0.3 area 0
!
end
copy running-config startup-config
```

## R3 (Dominio OSPF Area 0)

```cisco
enable
configure terminal
hostname R3
!
interface Loopback0
 ip address 10.6.3.1 255.255.255.252
 ip ospf network point-to-point
!
interface Loopback1
 description Red sucursal OSPF
 ip address 172.16.30.1 255.255.255.0
 ip ospf network point-to-point
!
interface GigabitEthernet0/0
 description Enlace OSPF Area 0 hacia R2 (ASBR)
 ip address 10.6.23.2 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 shutdown
!
router ospf 1
 router-id 10.6.3.1
 network 10.6.3.0 0.0.0.3 area 0
 network 10.6.23.0 0.0.0.3 area 0
 network 172.16.30.0 0.0.0.255 area 0
!
end
copy running-config startup-config
```

## Explicación técnica y verificación

En este laboratorio, `R1` y `R2` operan bajo **EIGRP Named Mode** (`CORP`, AS 100), donde las interfaces pasivas se declaran en `af-interface` y la redistribución se configura bajo `topology base`. Al redistribuir `ospf 1` dentro de EIGRP, es obligatorio suministrar la métrica semilla (`10000` Kbps, `100` decenas de µs, confiabilidad `255`, carga `1`, MTU `1500`) porque el valor por defecto de EIGRP para rutas redistribuidas es infinito. En el sentido inverso (`R2` hacia `R3`), `redistribute eigrp 100 subnets` garantiza la inyección de prefijos sin clase como LSA Tipo 5 (`O E2`).

Adicionalmente, los `route-map` `OSPF-TO-EIGRP` y `EIGRP-TO-OSPF` implementan prevención de bucles mediante *route tagging*: las rutas procedentes de EIGRP reciben `tag 100` al entrar en OSPF y las de OSPF reciben `tag 200` al entrar en EIGRP, bloqueando cualquier re-inyección accidental si la topología escalara a múltiples ASBR.

```text
R2# show eigrp address-family ipv4 neighbors
EIGRP-IPv4 VR(CORP) Address-Family Neighbors for AS(100)
H   Address                 Interface              Hold Uptime   SRTT   RTO  Q  Seq
                                                   (sec)         (ms)       Cnt Num
0   10.6.12.1               Gi0/0                    12 00:04:10    4   100  0  5

R1# show ip route eigrp | include 172.16.30.0
D EX     172.16.30.0/24 [170/307200] via 10.6.12.2, 00:03:52, GigabitEthernet0/0
```
