# Solución — eBGP con dos proveedores: vecinos y mejor camino

## R1 (Edge empresarial - AS 65001)

```cisco
enable
configure terminal
hostname R1
!
interface Loopback0
 description Router-ID BGP y nucleo
 ip address 10.1.1.1 255.255.255.252
!
interface Loopback1
 description Red corporativa anunciada por BGP
 ip address 192.168.10.1 255.255.255.0
!
interface GigabitEthernet0/0
 description Enlace eBGP primario hacia R2 (ISP1)
 ip address 10.1.12.1 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 description Enlace eBGP secundario hacia R3 (ISP2)
 ip address 10.1.13.1 255.255.255.252
 no shutdown
!
route-map PREF-ISP1 permit 10
 description Prioriza rutas entrantes desde ISP1
 set local-preference 200
!
route-map AS-PREPEND permit 10
 description Penaliza retorno por ISP2 mediante AS-Path Prepend
 set as-path prepend 65001 65001
!
router bgp 65001
 bgp router-id 10.1.1.1
 bgp log-neighbor-changes
 no synchronization
 no auto-summary
 network 192.168.10.0 mask 255.255.255.0
 neighbor 10.1.12.2 remote-as 65100
 neighbor 10.1.12.2 description ISP1-Primario
 neighbor 10.1.12.2 route-map PREF-ISP1 in
 neighbor 10.1.13.2 remote-as 65200
 neighbor 10.1.13.2 description ISP2-Secundario
 neighbor 10.1.13.2 route-map AS-PREPEND out
!
end
clear ip bgp * soft
copy running-config startup-config
```

## R2 (ISP1 - AS 65100)

```cisco
enable
configure terminal
hostname R2
!
interface Loopback0
 description Router-ID BGP ISP1
 ip address 10.1.2.1 255.255.255.252
!
interface Loopback1
 description Prefijo externo simulado
 ip address 203.0.113.1 255.255.255.0
!
interface GigabitEthernet0/0
 description Enlace eBGP hacia R1
 ip address 10.1.12.2 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 description Enlace eBGP inter-ISP hacia R3
 ip address 10.1.23.1 255.255.255.252
 no shutdown
!
router bgp 65100
 bgp router-id 10.1.2.1
 bgp log-neighbor-changes
 no synchronization
 no auto-summary
 network 203.0.113.0 mask 255.255.255.0
 neighbor 10.1.12.1 remote-as 65001
 neighbor 10.1.23.2 remote-as 65200
!
end
copy running-config startup-config
```

## R3 (ISP2 - AS 65200)

```cisco
enable
configure terminal
hostname R3
!
interface Loopback0
 description Router-ID BGP ISP2
 ip address 10.1.3.1 255.255.255.252
!
interface Loopback1
 description Prefijo externo simulado
 ip address 203.0.113.1 255.255.255.0
!
interface GigabitEthernet0/0
 description Enlace eBGP inter-ISP hacia R2
 ip address 10.1.23.2 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 description Enlace eBGP hacia R1
 ip address 10.1.13.2 255.255.255.252
 no shutdown
!
router bgp 65200
 bgp router-id 10.1.3.1
 bgp log-neighbor-changes
 no synchronization
 no auto-summary
 network 203.0.113.0 mask 255.255.255.0
 neighbor 10.1.13.1 remote-as 65001
 neighbor 10.1.23.1 remote-as 65100
!
end
copy running-config startup-config
```

## Explicación técnica y verificación

En este escenario *dual-homed*, `R1` (`AS 65001`) recibe el prefijo externo `203.0.113.0/24` tanto de `R2` (`AS 65100`) como de `R3` (`AS 65200`). Al aplicar el `route-map PREF-ISP1` en dirección entrante (`in`) sobre el vecino `10.1.12.2`, `R1` eleva el atributo `Local Preference` a `200` (frente al valor predeterminado `100`), haciendo que el algoritmo *Best Path* de BGP elija invariablemente el enlace hacia `ISP1` para todo el tráfico saliente, incluso si en el futuro hubiera más saltos de AS detrás de `R2`.

Para controlar el tráfico de retorno (*inbound*) hacia el bloque corporativo `192.168.10.0/24`, `R1` aplica `AS-PREPEND` en sentido saliente (`out`) hacia `R3`, anteponiendo dos veces su propio ASN (`65001 65001`). Así, `R3` observa el prefijo con longitud de AS-Path de 3 saltos directamente desde `R1` frente a 2 saltos vía `R2` (`65100 65001`), prefiriendo encaminar el tráfico hacia `R1` a través de `R2`.

```text
R1# show ip bgp summary
BGP router identifier 10.1.1.1, local AS number 65001
Neighbor        V           AS MsgRcvd MsgSent   TblVer  InQ OutQ Up/Down  State/PfxRcd
10.1.12.2       4        65100      12      14        5    0    0 00:05:41        1
10.1.13.2       4        65200      11      14        5    0    0 00:05:38        1

R1# show ip bgp 203.0.113.0/24
BGP routing table entry for 203.0.113.0/24, version 5
Paths: (2 available, best #2, table default)
  10.1.13.2 from 10.1.13.2 (10.1.3.1)
      Origin IGP, metric 0, localpref 100, valid, external
  10.1.12.2 from 10.1.12.2 (10.1.2.1)
      Origin IGP, metric 0, localpref 200, valid, external, best
```
