# Solución — Enrutamiento PE-CE con OSPF sobre MPLS L3VPN (Superbackbone)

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
 ip address 10.26.0.1 255.255.255.255
!
interface Loopback10
 description VRF CUST-A LAN y Sham-Link
 vrf forwarding CUST-A
 ip address 172.26.1.1 255.255.255.255
!
interface GigabitEthernet0/0
 description Hacia P1 Gi0/0
 ip address 10.26.1.1 255.255.255.252
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia P2 Gi0/0
 ip address 10.26.14.1 255.255.255.252
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.26.0.1
 network 10.26.0.1 0.0.0.0 area 0
 network 10.26.1.0 0.0.0.3 area 0
 network 10.26.14.0 0.0.0.3 area 0
!
router ospf 10 vrf CUST-A
 router-id 172.26.1.1
 domain-id 0.0.0.10
 area 0 sham-link 172.26.1.1 172.26.2.1 cost 10
 redistribute bgp 65000 subnets
 network 172.26.1.1 0.0.0.0 area 0
!
router bgp 65000
 bgp router-id 10.26.0.1
 no bgp default ipv4-unicast
 neighbor 10.26.0.4 remote-as 65000
 neighbor 10.26.0.4 update-source Loopback0
 !
 address-family vpnv4
  neighbor 10.26.0.4 activate
  neighbor 10.26.0.4 send-community extended
 exit-address-family
 !
 address-family ipv4 vrf CUST-A
  redistribute connected
  redistribute ospf 10 match internal external 1 external 2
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
 ip address 10.26.0.2 255.255.255.255
!
interface GigabitEthernet0/0
 description Hacia PE1 Gi0/0
 ip address 10.26.1.2 255.255.255.252
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia PE2 Gi0/0
 ip address 10.26.2.1 255.255.255.252
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.26.0.2
 network 10.26.0.2 0.0.0.0 area 0
 network 10.26.1.0 0.0.0.3 area 0
 network 10.26.2.0 0.0.0.3 area 0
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
 ip address 10.26.0.3 255.255.255.255
!
interface GigabitEthernet0/0
 description Hacia PE1 Gi0/1
 ip address 10.26.14.2 255.255.255.252
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia PE2 Gi0/1
 ip address 10.26.3.1 255.255.255.252
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.26.0.3
 network 10.26.0.3 0.0.0.0 area 0
 network 10.26.14.0 0.0.0.3 area 0
 network 10.26.3.0 0.0.0.3 area 0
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
 ip address 10.26.0.4 255.255.255.255
!
interface Loopback1
 description Prefijo referencia lab
 ip address 10.26.4.1 255.255.255.252
!
interface Loopback10
 description VRF CUST-A LAN y Sham-Link
 vrf forwarding CUST-A
 ip address 172.26.2.1 255.255.255.255
!
interface GigabitEthernet0/0
 description Hacia P1 Gi0/1
 ip address 10.26.2.2 255.255.255.252
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia P2 Gi0/1
 ip address 10.26.3.2 255.255.255.252
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.26.0.4
 network 10.26.0.4 0.0.0.0 area 0
 network 10.26.2.0 0.0.0.3 area 0
 network 10.26.3.0 0.0.0.3 area 0
 network 10.26.4.0 0.0.0.3 area 0
!
router ospf 10 vrf CUST-A
 router-id 172.26.2.1
 domain-id 0.0.0.10
 area 0 sham-link 172.26.2.1 172.26.1.1 cost 10
 redistribute bgp 65000 subnets
 network 172.26.2.1 0.0.0.0 area 0
!
router bgp 65000
 bgp router-id 10.26.0.4
 no bgp default ipv4-unicast
 neighbor 10.26.0.1 remote-as 65000
 neighbor 10.26.0.1 update-source Loopback0
 !
 address-family vpnv4
  neighbor 10.26.0.1 activate
  neighbor 10.26.0.1 send-community extended
 exit-address-family
 !
 address-family ipv4 vrf CUST-A
  redistribute connected
  redistribute ospf 10 match internal external 1 external 2
 exit-address-family
end
```

## Explicación técnica

En un escenario PE-CE con OSPF sobre MPLS L3VPN, cada router `PE` ejecuta dos procesos OSPF independientes: el proceso global `ospf 1` para el IGP del núcleo (underlay MPLS) y el proceso `ospf 10 vrf CUST-A` dentro de la VRF del cliente. Al asociar la instancia `ospf 10` a una VRF, IOS activa automáticamente el comportamiento de *OSPF Superbackbone* (RFC 4577): cuando `PE1` redistribuye rutas de `ospf 10` hacia `router bgp 65000`, MP-BGP codifica el `domain-id 0.0.0.10`, el tipo de LSA y el coste en comunidades extendidas VPNv4. Gracias a que `PE2` comparte el mismo `domain-id`, el Superbackbone preserva los prefijos como rutas inter-área, y el `sham-link` entre `172.26.1.1/32` y `172.26.2.1/32` (anunciadas por MP-BGP y no por OSPF) establece una adyacencia lógica intra-área sobre MPLS. El comando `show ip ospf` en `PE1` refleja explícitamente el proceso asociado a la `vrf CUST-A` y su conexión al Superbackbone.

## Verificación esperada

```text
PE1# show ip ospf
 Routing Process "ospf 1" with ID 10.26.0.1
 ...
 Routing Process "ospf 10" with ID 172.26.1.1
 Domain ID type 0x0005, value 0.0.0.10
 Connected to MPLS VPN Superbackbone, VRF CUST-A
```
