# Solución — iBGP con Route Reflector y Loopbacks

## R1 (Cliente RR - AS 65001)

```cisco
enable
configure terminal
hostname R1
!
interface Loopback0
 description Origen iBGP y Router-ID
 ip address 10.2.1.1 255.255.255.252
 ip ospf network point-to-point
!
interface Loopback1
 description Red LAN anunciada en iBGP
 ip address 192.168.11.1 255.255.255.0
!
interface GigabitEthernet0/0
 description Enlace hacia R2 (RR)
 ip address 10.2.12.1 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 description Enlace IGP hacia R3
 ip address 10.2.13.1 255.255.255.252
 no shutdown
!
router ospf 1
 router-id 10.2.1.1
 network 10.2.1.0 0.0.0.3 area 0
 network 10.2.12.0 0.0.0.3 area 0
 network 10.2.13.0 0.0.0.3 area 0
!
router bgp 65001
 bgp router-id 10.2.1.1
 bgp log-neighbor-changes
 no synchronization
 network 192.168.11.0 mask 255.255.255.0
 neighbor 10.2.2.1 remote-as 65001
 neighbor 10.2.2.1 description Route-Reflector-R2
 neighbor 10.2.2.1 update-source Loopback0
!
end
copy running-config startup-config
```

## R2 (Route Reflector - AS 65001)

```cisco
enable
configure terminal
hostname R2
!
interface Loopback0
 description Origen iBGP y Cluster-ID del RR
 ip address 10.2.2.1 255.255.255.252
 ip ospf network point-to-point
!
interface GigabitEthernet0/0
 description Enlace hacia R1
 ip address 10.2.12.2 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 description Enlace hacia R3
 ip address 10.2.23.1 255.255.255.252
 no shutdown
!
router ospf 1
 router-id 10.2.2.1
 network 10.2.2.0 0.0.0.3 area 0
 network 10.2.12.0 0.0.0.3 area 0
 network 10.2.23.0 0.0.0.3 area 0
!
router bgp 65001
 bgp router-id 10.2.2.1
 bgp log-neighbor-changes
 no synchronization
 neighbor 10.2.1.1 remote-as 65001
 neighbor 10.2.1.1 description Cliente-RR-R1
 neighbor 10.2.1.1 update-source Loopback0
 neighbor 10.2.1.1 route-reflector-client
 neighbor 10.2.1.1 next-hop-self
 neighbor 10.2.3.1 remote-as 65001
 neighbor 10.2.3.1 description Cliente-RR-R3
 neighbor 10.2.3.1 update-source Loopback0
 neighbor 10.2.3.1 route-reflector-client
 neighbor 10.2.3.1 next-hop-self
!
end
copy running-config startup-config
```

## R3 (Cliente RR - AS 65001)

```cisco
enable
configure terminal
hostname R3
!
interface Loopback0
 description Origen iBGP y Router-ID
 ip address 10.2.3.1 255.255.255.252
 ip ospf network point-to-point
!
interface Loopback1
 description Red LAN anunciada en iBGP
 ip address 192.168.33.1 255.255.255.0
!
interface GigabitEthernet0/0
 description Enlace hacia R2 (RR)
 ip address 10.2.23.2 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 description Enlace IGP hacia R1
 ip address 10.2.13.2 255.255.255.252
 no shutdown
!
router ospf 1
 router-id 10.2.3.1
 network 10.2.3.0 0.0.0.3 area 0
 network 10.2.23.0 0.0.0.3 area 0
 network 10.2.13.0 0.0.0.3 area 0
!
router bgp 65001
 bgp router-id 10.2.3.1
 bgp log-neighbor-changes
 no synchronization
 network 192.168.33.0 mask 255.255.255.0
 neighbor 10.2.2.1 remote-as 65001
 neighbor 10.2.2.1 description Route-Reflector-R2
 neighbor 10.2.2.1 update-source Loopback0
!
end
copy running-config startup-config
```

## Explicación técnica y verificación

OSPFv2 proporciona la conectividad subyacente entre las interfaces `Loopback0` de `R1`, `R2` y `R3` (incluyendo el enlace redundante `R1-R3` para que, ante una falla física en un enlace, las sesiones iBGP sigan convergiendo por el camino alterno). En el plano BGP, la regla de *split-horizon* de iBGP impediría normalmente que `R2` reenvíe a `R3` el prefijo `192.168.11.0/24` aprendido por iBGP desde `R1`. Al declarar a ambos vecinos con `route-reflector-client` en `R2`, este actúa como *Route Reflector* y refleja las actualizaciones añadiendo los atributos de prevención de bucles `Originator-ID` y `Cluster-List`.

Nótese que un Route Reflector no modifica por defecto el atributo `NEXT_HOP` al reflejar rutas iBGP (por diseño, el tráfico de datos entre `192.168.11.0/24` y `192.168.33.0/24` sigue la ruta IGP más corta por `Gi0/1` directo entre `R1` y `R3` si el Next-Hop se conserva como `10.2.1.1`/`10.2.3.1`, mientras que `next-hop-self` en `R2` protege futuras rutas eBGP que entren por `R2`).

```text
R2# show ip bgp neighbors | include BGP neighbor|Route-Reflector
BGP neighbor is 10.2.1.1,  remote AS 65001, internal link
  Route-Reflector Client
BGP neighbor is 10.2.3.1,  remote AS 65001, internal link
  Route-Reflector Client

R1# show ip bgp 192.168.33.0/24
BGP routing table entry for 192.168.33.0/24, version 3
Paths: (1 available, best #1, table default)
  10.2.3.1 (metric 2) from 10.2.2.1 (10.2.2.1)
      Origin IGP, metric 0, localpref 100, valid, internal, best
      Originator: 10.2.3.1, Cluster list: 10.2.2.1
```
