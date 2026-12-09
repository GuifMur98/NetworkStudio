# Solución: BFD (Bidirectional Forwarding Detection) para BGP/OSPF

## Configuración de R1
```cisco
configure terminal
hostname R1
!
interface Loopback0
 ip address 10.32.1.1 255.255.255.252
!
interface Gi0/0
 ip address 10.32.12.1 255.255.255.252
 bfd interval 100 min_rx 100 multiplier 3
 no shutdown
!
interface Gi0/1
 ip address 10.32.13.1 255.255.255.252
 bfd interval 100 min_rx 100 multiplier 3
 no shutdown
!
router ospf 1
 router-id 10.32.1.1
 bfd all-interfaces
 network 10.32.0.0 0.0.255.255 area 0
end
```

## Configuración de R2 y R3
```cisco
! --- R2 ---
configure terminal
hostname R2
interface Loopback0
 ip address 10.32.2.1 255.255.255.252
interface Gi0/0
 ip address 10.32.12.2 255.255.255.252
 bfd interval 100 min_rx 100 multiplier 3
 no shutdown
interface Gi0/1
 ip address 10.32.23.1 255.255.255.252
 bfd interval 100 min_rx 100 multiplier 3
 no shutdown
router ospf 1
 router-id 10.32.2.1
 bfd all-interfaces
 network 10.32.0.0 0.0.255.255 area 0
end

! --- R3 ---
configure terminal
hostname R3
interface Loopback0
 ip address 10.32.3.1 255.255.255.252
interface Gi0/0
 ip address 10.32.23.2 255.255.255.252
 bfd interval 100 min_rx 100 multiplier 3
 no shutdown
interface Gi0/1
 ip address 10.32.13.2 255.255.255.252
 bfd interval 100 min_rx 100 multiplier 3
 no shutdown
router ospf 1
 router-id 10.32.3.1
 bfd all-interfaces
 network 10.32.0.0 0.0.255.255 area 0
end
```

## Explicación técnica y verificación
Al habilitar `bfd interval 100 min_rx 100 multiplier 3` en las interfaces y `bfd all-interfaces` en `router ospf 1`, cada adyacencia OSPF registra una sesión BFD en el mismo enlace. Cuando falla un segmento intermedio (como un switch o corte óptico sin caída de señal física en `Gi0/0`), BFD detecta la pérdida tras 300 ms y notifica inmediatamente a OSPF para recalcular SPF hacia el camino alternativo sin aguardar los 40 segundos del Dead Interval. Ejecutando `show bfd neighbors` en `R1` se verifica el estado `Up` de los vecinos.
