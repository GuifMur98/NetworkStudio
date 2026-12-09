# Solución: Multicast Empresarial: PIM Sparse Mode y Static RP

## Configuración de R1-SRC
```cisco
configure terminal
hostname R1-SRC
!
ip multicast-routing
ip pim rp-address 10.255.0.2
!
interface GigabitEthernet0/0
 ip address 10.12.0.1 255.255.255.252
 ip pim sparse-mode
 no shutdown
!
router ospf 1
 router-id 10.12.0.1
 network 10.12.0.0 0.0.0.3 area 0
end
```

## Configuración de R2-RP (Rendezvous Point)
```cisco
configure terminal
hostname R2-RP
!
ip multicast-routing
ip pim rp-address 10.255.0.2
!
interface Loopback0
 ip address 10.255.0.2 255.255.255.255
 ip pim sparse-mode
!
interface GigabitEthernet0/0
 ip address 10.12.0.2 255.255.255.252
 ip pim sparse-mode
 no shutdown
!
interface GigabitEthernet0/1
 ip address 10.23.0.1 255.255.255.252
 ip pim sparse-mode
 no shutdown
!
router ospf 1
 router-id 10.255.0.2
 network 10.255.0.2 0.0.0.0 area 0
 network 10.12.0.0 0.0.0.3 area 0
 network 10.23.0.0 0.0.0.3 area 0
end
```

## Configuración de R3-RCV
```cisco
configure terminal
hostname R3-RCV
!
ip multicast-routing
ip pim rp-address 10.255.0.2
!
interface GigabitEthernet0/0
 ip address 10.23.0.2 255.255.255.252
 ip pim sparse-mode
 ip igmp join-group 239.1.1.10
 no shutdown
!
router ospf 1
 router-id 10.23.0.2
 network 10.23.0.0 0.0.0.3 area 0
end
```

## Explicación técnica y verificación
Con `ip multicast-routing` habilitado y OSPF Área 0 proporcionando alcanzabilidad unicast hacia `10.255.0.2/32`, los tres routers establecen vecindades PIM Sparse Mode en sus enlaces. Al configurar `ip igmp join-group 239.1.1.10` en `R3-RCV`, este genera un mensaje `PIM (*, G) Join` hacia el RP (`R2-RP`), creando la entrada `(*, 239.1.1.10)` en `show ip mroute` con la lista de interfaces salientes (OIL) hacia `Gi0/1`. Con `show ip pim neighbor`, `show ip mroute` y `show ip igmp groups` se valida el plano multicast completo.
