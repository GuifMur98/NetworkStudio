# Solución — Enrutamiento PE-CE con eBGP (AS-Override y AllowAS-in)

## Configuración completa por dispositivo

### PE1

```cisco
configure terminal
hostname PE1
ip cef
mpls ip
mpls label protocol ldp
mpls ldp router-id Loopback0 force
!
vrf definition CUST-A
 rd 65000:100
 route-target export 65000:100
 route-target import 65000:100
 !
 address-family ipv4
 exit-address-family
!
interface Loopback0
 ip address 10.27.0.1 255.255.255.255
!
interface Loopback10
 description Segmento PE-CE VRF CUST-A (Sitio 1)
 vrf forwarding CUST-A
 ip address 192.168.100.1 255.255.255.252
!
interface GigabitEthernet0/0
 description Hacia P1 Gi0/0
 ip address 10.27.1.1 255.255.255.252
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia P2 Gi0/0
 ip address 10.27.14.1 255.255.255.252
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.27.0.1
 network 10.27.0.1 0.0.0.0 area 0
 network 10.27.1.0 0.0.0.3 area 0
 network 10.27.14.0 0.0.0.3 area 0
!
route-map SET-SOO-SITE1 permit 10
 set extcommunity soo 65000:1
!
router bgp 65000
 bgp router-id 10.27.0.1
 no bgp default ipv4-unicast
 neighbor 10.27.0.4 remote-as 65000
 neighbor 10.27.0.4 update-source Loopback0
 !
 address-family vpnv4
  neighbor 10.27.0.4 activate
  neighbor 10.27.0.4 send-community extended
 exit-address-family
 !
 address-family ipv4 vrf CUST-A
  redistribute connected
  neighbor 192.168.100.2 remote-as 65100
  neighbor 192.168.100.2 activate
  neighbor 192.168.100.2 as-override
  neighbor 192.168.100.2 route-map SET-SOO-SITE1 in
  neighbor 192.168.100.2 allowas-in 1
 exit-address-family
end
```

### P1

```cisco
configure terminal
hostname P1
ip cef
mpls ip
mpls label protocol ldp
mpls ldp router-id Loopback0 force
!
interface Loopback0
 ip address 10.27.0.2 255.255.255.255
!
interface GigabitEthernet0/0
 description Hacia PE1 Gi0/0
 ip address 10.27.1.2 255.255.255.252
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia PE2 Gi0/0
 ip address 10.27.2.1 255.255.255.252
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.27.0.2
 network 10.27.0.2 0.0.0.0 area 0
 network 10.27.1.0 0.0.0.3 area 0
 network 10.27.2.0 0.0.0.3 area 0
end
```

### P2

```cisco
configure terminal
hostname P2
ip cef
mpls ip
mpls label protocol ldp
mpls ldp router-id Loopback0 force
!
interface Loopback0
 ip address 10.27.0.3 255.255.255.255
!
interface GigabitEthernet0/0
 description Hacia PE1 Gi0/1
 ip address 10.27.14.2 255.255.255.252
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia PE2 Gi0/1
 ip address 10.27.3.1 255.255.255.252
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.27.0.3
 network 10.27.0.3 0.0.0.0 area 0
 network 10.27.14.0 0.0.0.3 area 0
 network 10.27.3.0 0.0.0.3 area 0
end
```

### PE2

```cisco
configure terminal
hostname PE2
ip cef
mpls ip
mpls label protocol ldp
mpls ldp router-id Loopback0 force
!
vrf definition CUST-A
 rd 65000:100
 route-target export 65000:100
 route-target import 65000:100
 !
 address-family ipv4
 exit-address-family
!
interface Loopback0
 ip address 10.27.0.4 255.255.255.255
!
interface Loopback1
 description Prefijo referencia lab
 ip address 10.27.4.1 255.255.255.252
!
interface Loopback10
 description Segmento PE-CE VRF CUST-A (Sitio 2)
 vrf forwarding CUST-A
 ip address 192.168.200.1 255.255.255.252
!
interface GigabitEthernet0/0
 description Hacia P1 Gi0/1
 ip address 10.27.2.2 255.255.255.252
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia P2 Gi0/1
 ip address 10.27.3.2 255.255.255.252
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.27.0.4
 network 10.27.0.4 0.0.0.0 area 0
 network 10.27.2.0 0.0.0.3 area 0
 network 10.27.3.0 0.0.0.3 area 0
 network 10.27.4.0 0.0.0.3 area 0
!
route-map SET-SOO-SITE2 permit 10
 set extcommunity soo 65000:2
!
router bgp 65000
 bgp router-id 10.27.0.4
 no bgp default ipv4-unicast
 neighbor 10.27.0.1 remote-as 65000
 neighbor 10.27.0.1 update-source Loopback0
 !
 address-family vpnv4
  neighbor 10.27.0.1 activate
  neighbor 10.27.0.1 send-community extended
 exit-address-family
 !
 address-family ipv4 vrf CUST-A
  redistribute connected
  neighbor 192.168.200.2 remote-as 65100
  neighbor 192.168.200.2 activate
  neighbor 192.168.200.2 as-override
  neighbor 192.168.200.2 route-map SET-SOO-SITE2 in
  neighbor 192.168.200.2 allowas-in 1
 exit-address-family
end
```

## Explicación técnica

Cuando múltiples sitios de un mismo cliente utilizan el mismo ASN (`65100`) para establecer sesiones eBGP con los routers `PE` del proveedor (`AS 65000`), el algoritmo estándar de prevención de bucles de BGP hace que el `CE` receptor descarte prefijos cuyo `AS_PATH` contenga `65100`. Configurando `neighbor ... as-override` dentro de `address-family ipv4 vrf CUST-A` en `PE1` y `PE2`, el `PE` sustituye cada aparición de `65100` por `65000` antes de anunciar la ruta al vecino `CE`, permitiendo que la ruta sea aceptada de forma transparente. Para preservar la protección contra bucles en escenarios con doble enlace (*dual-homed*), el `route-map` aplica la comunidad extendida *Site-of-Origin* (`soo 65000:1` y `65000:2`), bloqueando la reimportación de rutas hacia el sitio de origen. Adicionalmente, `show running-config | section router bgp` confirma la directiva `as-override` activa en `PE1`.

## Verificación esperada

```text
PE1# show running-config | section router bgp
router bgp 65000
 bgp router-id 10.27.0.1
 no bgp default ipv4-unicast
 neighbor 10.27.0.4 remote-as 65000
 neighbor 10.27.0.4 update-source Loopback0
 !
 address-family vpnv4
  neighbor 10.27.0.4 activate
  neighbor 10.27.0.4 send-community extended
 exit-address-family
 !
 address-family ipv4 vrf CUST-A
  redistribute connected
  neighbor 192.168.100.2 remote-as 65100
  neighbor 192.168.100.2 activate
  neighbor 192.168.100.2 as-override
  neighbor 192.168.100.2 route-map SET-SOO-SITE1 in
  neighbor 192.168.100.2 allowas-in 1
 exit-address-family
```
