# Solución: PBR Avanzado Condicionado por IP SLA y Boolean Object Tracking

## Configuración de EDGE-R1
```cisco
configure terminal
hostname EDGE-R1
!
ip sla 10
 icmp-echo 10.1.0.2 source-interface GigabitEthernet0/0
 frequency 5
ip sla schedule 10 life forever start-time now
!
ip sla 20
 icmp-echo 10.2.0.2 source-interface GigabitEthernet0/1
 frequency 5
ip sla schedule 20 life forever start-time now
!
track 10 ip sla 10 reachability
track 20 ip sla 20 reachability
track 100 list boolean or
 object 10
 object 20
!
access-list 101 permit ip 192.168.10.0 0.0.0.255 any
!
route-map PBR-POLICY permit 10
 match ip address 101
 set ip next-hop verify-availability 10.1.0.2 10 track 10
 set ip next-hop verify-availability 10.2.0.2 20 track 20
!
interface GigabitEthernet0/0
 ip address 10.1.0.1 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 ip address 10.2.0.1 255.255.255.252
 no shutdown
end
```

## Configuración de ISP-A e ISP-B
```cisco
! --- ISP-A ---
configure terminal
hostname ISP-A
interface GigabitEthernet0/0
 ip address 10.1.0.2 255.255.255.252
 no shutdown
end

! --- ISP-B ---
configure terminal
hostname ISP-B
interface GigabitEthernet0/0
 ip address 10.2.0.2 255.255.255.252
 no shutdown
end
```

## Explicación técnica y verificación
Las sondas `ip sla 10` e `ip sla 20` evalúan cada 5 segundos la alcanzabilidad real ICMP hacia `ISP-A` (`10.1.0.2`) e `ISP-B` (`10.2.0.2`), alimentando los objetos `track 10`, `track 20` y el agregador lógico `track 100 list boolean or`. Dentro de `PBR-POLICY`, la cláusula `set ip next-hop verify-availability` prioriza `10.1.0.2` (secuencia 10) mientras `track 10` esté `Up`, conmutando de forma transparente hacia `10.2.0.2` (secuencia 20) si `ISP-A` deja de responder. Con `show track brief` y `show route-map PBR-POLICY` en `EDGE-R1` se valida el estado operativo.
