# Solución Oficial — eBGP: Peering con ISP y Multihoming empresarial

## Router R1-EDGE (AS 65001)

```cisco
enable
configure terminal
hostname R1-EDGE

! Configuración de interfaces WAN y LAN
interface GigabitEthernet0/0
 description WAN-A-ISP-A
 ip address 203.0.113.2 255.255.255.252
 no shutdown
 exit

interface GigabitEthernet0/1
 description WAN-A-ISP-B
 ip address 198.51.100.2 255.255.255.252
 no shutdown
 exit

interface Loopback0
 description PREFIJO-EMPRESA-PUBLICO
 ip address 198.18.1.1 255.255.255.0
 no shutdown
 exit

! Configuración del proceso BGP 65001
router bgp 65001
 bgp router-id 198.18.1.1
 neighbor 203.0.113.1 remote-as 65100
 neighbor 203.0.113.1 description ENLACE-PRIMARIO-ISP-A
 neighbor 198.51.100.1 remote-as 65200
 neighbor 198.51.100.1 description ENLACE-SECUNDARIO-ISP-B
 
 ! Anuncio del prefijo corporativo a Internet
 network 198.18.1.0 mask 255.255.255.0
 exit

end
write memory
```

---

## Router ISP-A (AS 65100)

```cisco
enable
configure terminal
hostname ISP-A

interface GigabitEthernet0/0
 description CLIENTE-R1-EDGE
 ip address 203.0.113.1 255.255.255.252
 no shutdown
 exit

interface GigabitEthernet0/1
 description TRANSITO-ISP-B
 ip address 209.165.200.1 255.255.255.252
 no shutdown
 exit

interface Loopback0
 description DNS-PUBLICO
 ip address 8.8.8.8 255.255.255.255
 no shutdown
 exit

router bgp 65100
 bgp router-id 8.8.8.8
 neighbor 203.0.113.2 remote-as 65001
 neighbor 209.165.200.2 remote-as 65200
 network 8.8.8.8 mask 255.255.255.255
 exit

end
write memory
```

---

## Router ISP-B (AS 65200)

```cisco
enable
configure terminal
hostname ISP-B

interface GigabitEthernet0/0
 description CLIENTE-R1-EDGE
 ip address 198.51.100.1 255.255.255.252
 no shutdown
 exit

interface GigabitEthernet0/1
 description TRANSITO-ISP-A
 ip address 209.165.200.2 255.255.255.252
 no shutdown
 exit

interface Loopback0
 description CLOUD-PUBLICO
 ip address 1.1.1.1 255.255.255.255
 no shutdown
 exit

router bgp 65200
 bgp router-id 1.1.1.1
 neighbor 198.51.100.2 remote-as 65001
 neighbor 209.165.200.1 remote-as 65100
 network 1.1.1.1 mask 255.255.255.255
 exit

end
write memory
```

---

## Comandos de Verificación Recomendados

```cisco
R1-EDGE# show ip bgp summary
R1-EDGE# show ip bgp
R1-EDGE# show ip bgp neighbors 203.0.113.1 advertised-routes
R1-EDGE# show ip bgp neighbors 198.51.100.1 advertised-routes
R1-EDGE# show ip route bgp
R1-EDGE# ping 8.8.8.8 source loopback0
R1-EDGE# ping 1.1.1.1 source loopback0
```
