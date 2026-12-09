# Solución — Manipulación de atributos BGP (Weight, MED, AS-Path)

## R1 (AS 65001)

```cisco
enable
configure terminal
hostname R1
!
interface Loopback0
 description Router-ID BGP
 ip address 10.3.1.1 255.255.255.252
!
interface Loopback1
 description Red corporativa anunciada a ambos pares
 ip address 172.16.10.1 255.255.255.0
!
interface GigabitEthernet0/0
 description Enlace eBGP hacia R2 (AS 65100)
 ip address 10.3.12.1 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 description Enlace eBGP hacia R3 (AS 65200)
 ip address 10.3.13.1 255.255.255.252
 no shutdown
!
ip prefix-list PL-PREF-A seq 10 permit 198.51.100.0/24
!
route-map SET-WEIGHT-R3 permit 10
 match ip address prefix-list PL-PREF-A
 set weight 500
!
route-map SET-WEIGHT-R3 permit 20
!
route-map MED-ISP1 permit 10
 set metric 50
!
route-map AS-PREPEND permit 10
 set as-path prepend 65001 65001
 set metric 200
!
router bgp 65001
 bgp router-id 10.3.1.1
 bgp log-neighbor-changes
 no synchronization
 no auto-summary
 network 172.16.10.0 mask 255.255.255.0
 neighbor 10.3.12.2 remote-as 65100
 neighbor 10.3.12.2 route-map MED-ISP1 out
 neighbor 10.3.13.2 remote-as 65200
 neighbor 10.3.13.2 route-map SET-WEIGHT-R3 in
 neighbor 10.3.13.2 route-map AS-PREPEND out
!
end
clear ip bgp * soft
copy running-config startup-config
```

## R2 (AS 65100)

```cisco
enable
configure terminal
hostname R2
!
interface Loopback0
 description Router-ID BGP
 ip address 10.3.2.1 255.255.255.252
!
interface Loopback1
 ip address 198.51.100.1 255.255.255.0
!
interface Loopback2
 ip address 203.0.113.1 255.255.255.0
!
interface GigabitEthernet0/0
 description Enlace eBGP hacia R1
 ip address 10.3.12.2 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 description Enlace eBGP hacia R3
 ip address 10.3.23.1 255.255.255.252
 no shutdown
!
router bgp 65100
 bgp router-id 10.3.2.1
 bgp log-neighbor-changes
 no synchronization
 no auto-summary
 network 198.51.100.0 mask 255.255.255.0
 network 203.0.113.0 mask 255.255.255.0
 neighbor 10.3.12.1 remote-as 65001
 neighbor 10.3.23.2 remote-as 65200
!
end
copy running-config startup-config
```

## R3 (AS 65200)

```cisco
enable
configure terminal
hostname R3
!
interface Loopback0
 description Router-ID BGP
 ip address 10.3.3.1 255.255.255.252
!
interface Loopback1
 ip address 198.51.100.1 255.255.255.0
!
interface Loopback2
 ip address 203.0.113.1 255.255.255.0
!
interface GigabitEthernet0/0
 description Enlace eBGP hacia R2
 ip address 10.3.23.2 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 description Enlace eBGP hacia R1
 ip address 10.3.13.2 255.255.255.252
 no shutdown
!
router bgp 65200
 bgp router-id 10.3.3.1
 bgp log-neighbor-changes
 no synchronization
 no auto-summary
 network 198.51.100.0 mask 255.255.255.0
 network 203.0.113.0 mask 255.255.255.0
 neighbor 10.3.13.1 remote-as 65001
 neighbor 10.3.23.1 remote-as 65100
!
end
copy running-config startup-config
```

## Explicación técnica y verificación

Esta solución demuestra tres mecanismos complementarios de ingeniería de tráfico BGP. En sentido entrante sobre `R1`, `SET-WEIGHT-R3` asigna `Weight 500` selectivamente a `198.51.100.0/24` (coincidiendo con `PL-PREF-A`), mientras la secuencia `permit 20` deja pasar `203.0.113.0/24` sin alterar su `Weight` por defecto (`0`). Como resultado, `R1` enruta `198.51.100.0/24` hacia `R3` y desempata `203.0.113.0/24` según los criterios estándar (menor Router-ID de par `10.3.2.1` en `R2`, o ruta más antigua).

En sentido saliente desde `R1`, `AS-PREPEND` añade dos saltos `65001` y fija `MED 200` hacia `R3`, mientras `MED-ISP1` fija `MED 50` hacia `R2`. Esto permite comprobar tanto la precedencia absoluta de `Weight` en el plano local como el uso combinado de `AS-Path` y `MED` en las actualizaciones eBGP anunciadas al exterior.

```text
R1# show ip bgp
BGP table version is 6, local router ID is 10.3.1.1
   Network          Next Hop            Metric LocPrf Weight Path
 *> 172.16.10.0/24   0.0.0.0                  0         32768 i
 *  198.51.100.0     10.3.12.2                0             0 65100 i
 *>                  10.3.13.2                0           500 65200 i
 *> 203.0.113.0      10.3.12.2                0             0 65100 i
 *                   10.3.13.2                0             0 65200 i
```
