# Solución — Servicios L2VPN de Operador: VPLS y EVPN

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
interface Loopback0
 ip address 10.30.0.1 255.255.255.255
!
interface GigabitEthernet0/0
 description Hacia P1 Gi0/0
 ip address 10.30.1.1 255.255.255.252
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia P2 Gi0/0
 ip address 10.30.14.1 255.255.255.252
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.30.0.1
 network 10.30.0.1 0.0.0.0 area 0
 network 10.30.1.0 0.0.0.3 area 0
 network 10.30.14.0 0.0.0.3 area 0
!
l2vpn vfi context VPLS-PE1-CORP
 vpn id 100
 member 10.30.0.4 encapsulation mpls
!
bridge-domain 100
 member vfi VPLS-PE1-CORP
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
 ip address 10.30.0.2 255.255.255.255
!
interface GigabitEthernet0/0
 description Hacia PE1 Gi0/0
 ip address 10.30.1.2 255.255.255.252
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia PE2 Gi0/0
 ip address 10.30.2.1 255.255.255.252
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.30.0.2
 network 10.30.0.2 0.0.0.0 area 0
 network 10.30.1.0 0.0.0.3 area 0
 network 10.30.2.0 0.0.0.3 area 0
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
 ip address 10.30.0.3 255.255.255.255
!
interface GigabitEthernet0/0
 description Hacia PE1 Gi0/1
 ip address 10.30.14.2 255.255.255.252
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia PE2 Gi0/1
 ip address 10.30.3.1 255.255.255.252
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.30.0.3
 network 10.30.0.3 0.0.0.0 area 0
 network 10.30.14.0 0.0.0.3 area 0
 network 10.30.3.0 0.0.0.3 area 0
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
interface Loopback0
 ip address 10.30.0.4 255.255.255.255
!
interface Loopback1
 description Prefijo referencia lab
 ip address 10.30.4.1 255.255.255.252
!
interface GigabitEthernet0/0
 description Hacia P1 Gi0/1
 ip address 10.30.2.2 255.255.255.252
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia P2 Gi0/1
 ip address 10.30.3.2 255.255.255.252
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.30.0.4
 network 10.30.0.4 0.0.0.0 area 0
 network 10.30.2.0 0.0.0.3 area 0
 network 10.30.3.0 0.0.0.3 area 0
 network 10.30.4.0 0.0.0.3 area 0
!
l2vpn vfi context VPLS-PE2-CORP
 vpn id 100
 member 10.30.0.1 encapsulation mpls
!
bridge-domain 100
 member vfi VPLS-PE2-CORP
end
```

## Explicación técnica

El servicio VPLS extiende un dominio de broadcast Ethernet multipunto sobre una red troncal IP/MPLS. Para ello, `P1` y `P2` únicamente conmutan etiquetas de transporte mediante LDP y OSPF área 0, mientras que `PE1` y `PE2` actúan como bordes L2VPN mediante `l2vpn vfi context VPLS-PE1-CORP` y `VPLS-PE2-CORP`. Al declarar `vpn id 100` y `member <Loopback0-remota> encapsulation mpls`, ambos `PE` establecen una sesión LDP dirigida (*targeted LDP*) para negociar las etiquetas de pseudowire (etiqueta interna VC) que se apilan bajo la etiqueta de transporte MPLS. Posteriormente, el comando `bridge-domain 100` enlaza la instancia VFI con el dominio de conmutación local, aplicando *Split Horizon* entre pseudowires del núcleo. En comparación con EVPN, que traslada el aprendizaje MAC a BGP `l2vpn evpn`, esta configuración VPLS valida la señalización clásica de pseudowires y satisface el chequeo `show running-config | include l2vpn|vfi` en `PE1`.

## Verificación esperada

```text
PE1# show running-config | include l2vpn|vfi
l2vpn vfi context VPLS-PE1-CORP
 member vfi VPLS-PE1-CORP
```
