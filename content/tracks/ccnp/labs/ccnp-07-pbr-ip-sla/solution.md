# Solución — Policy-Based Routing (PBR) con seguimiento IP SLA

## R1 (Router de borde con PBR, IP SLA y Tracking)

```cisco
enable
configure terminal
hostname R1
!
interface Loopback0
 ip address 10.7.1.1 255.255.255.252
!
interface Loopback1
 description Subred LAN origen para pruebas PBR
 ip address 192.168.70.1 255.255.255.0
!
interface GigabitEthernet0/0
 description Enlace WAN primario hacia R2
 ip address 10.7.12.1 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 description Enlace WAN secundario hacia R3
 ip address 10.7.13.1 255.255.255.252
 no shutdown
!
ip route 203.0.113.10 255.255.255.255 10.7.13.2
!
ip sla 1
 icmp-echo 10.7.12.2 source-interface GigabitEthernet0/0
 frequency 5
ip sla schedule 1 life forever start-time now
!
track 1 ip sla 1 reachability
!
ip access-list extended ACL-PBR-LAN
 permit ip 192.168.70.0 0.0.0.255 host 203.0.113.10
!
route-map PBR-WAN permit 10
 match ip address ACL-PBR-LAN
 set ip next-hop verify-availability 10.7.12.2 10 track 1
 set ip next-hop 10.7.13.2
!
ip local policy route-map PBR-WAN
!
end
copy running-config startup-config
```

## R2 (WAN Primaria)

```cisco
enable
configure terminal
hostname R2
!
interface Loopback0
 ip address 10.7.2.1 255.255.255.252
!
interface Loopback1
 description Destino remoto simulado
 ip address 203.0.113.10 255.255.255.255
!
interface GigabitEthernet0/0
 description Enlace hacia R1
 ip address 10.7.12.2 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 description Enlace hacia R3
 ip address 10.7.23.1 255.255.255.252
 no shutdown
!
ip route 192.168.70.0 255.255.255.0 10.7.12.1
!
end
copy running-config startup-config
```

## R3 (WAN Respaldo)

```cisco
enable
configure terminal
hostname R3
!
interface Loopback0
 ip address 10.7.3.1 255.255.255.252
!
interface Loopback1
 description Destino remoto simulado (respaldo)
 ip address 203.0.113.10 255.255.255.255
!
interface GigabitEthernet0/0
 description Enlace hacia R2
 ip address 10.7.23.2 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 description Enlace hacia R1
 ip address 10.7.13.2 255.255.255.252
 no shutdown
!
ip route 192.168.70.0 255.255.255.0 10.7.13.1
!
end
copy running-config startup-config
```

## Explicación técnica y verificación

Aunque la tabla de enrutamiento estática de `R1` apunta `203.0.113.10/32` hacia `R3` (`10.7.13.2`), la política `PBR-WAN` intercepta los paquetes originados en `192.168.70.0/24` mediante `ip local policy route-map PBR-WAN` antes de consultar la RIB. Mientras la sonda `ip sla 1` reciba respuestas ICMP Echo desde `10.7.12.2` cada 5 segundos, `track 1` permanece en estado `Up` y la sentencia `set ip next-hop verify-availability 10.7.12.2 10 track 1` fuerza el reenvío por la WAN primaria (`R2`).

Si `R2` deja de responder o falla un enlace intermedio sin caída física en `R1`, `track 1` transiciona a `Down`, la entrada condicionada de PBR se invalida automáticamente y el router aplica el segundo salto `set ip next-hop 10.7.13.2` (o recurre al enrutamiento normal hacia `R3`), evitando pérdida silenciosa de paquetes.

```text
R1# show route-map
route-map PBR-WAN, permit, sequence 10
  Match clauses:
    ip address (access-lists): ACL-PBR-LAN
  Set clauses:
    ip next-hop verify-availability 10.7.12.2 10 track 1  [up]
    ip next-hop 10.7.13.2
  Policy routing matches: 5 packets, 500 bytes

R1# show track 1
Track 1
  IP SLA 1 reachability
  Reachability is Up
    1 change, last change 00:03:18
  Latest operation return code: OK
```
