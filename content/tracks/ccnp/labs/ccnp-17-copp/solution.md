# Solución: Control Plane Policing (CoPP) contra saturación CPU

## Configuración de R1
```cisco
configure terminal
hostname R1
!
ip access-list extended ACL-ROUTING
 permit ospf any any
 permit tcp any any eq bgp
!
ip access-list extended ACL-ICMP
 permit icmp any any
!
class-map match-all CM-ROUTING
 match access-group name ACL-ROUTING
!
class-map match-all CM-ICMP
 match access-group name ACL-ICMP
!
policy-map PM-COPP
 class CM-ROUTING
  police 500000 conform-action transmit exceed-action transmit
 class CM-ICMP
  police 64000 conform-action transmit exceed-action drop
 class class-default
  police 128000 conform-action transmit exceed-action drop
!
control-plane
 service-policy input PM-COPP
!
interface Loopback0
 ip address 10.17.1.1 255.255.255.252
interface Gi0/0
 ip address 10.17.12.1 255.255.255.252
 no shutdown
interface Gi0/1
 ip address 10.17.13.1 255.255.255.252
 no shutdown
end
```

## Configuración de R2 y R3
```cisco
! --- R2 ---
configure terminal
hostname R2
interface Loopback0
 ip address 10.17.2.1 255.255.255.252
interface Gi0/0
 ip address 10.17.12.2 255.255.255.252
 no shutdown
interface Gi0/1
 ip address 10.17.23.1 255.255.255.252
 no shutdown
end

! --- R3 ---
configure terminal
hostname R3
interface Loopback0
 ip address 10.17.3.1 255.255.255.252
interface Gi0/0
 ip address 10.17.23.2 255.255.255.252
 no shutdown
interface Gi0/1
 ip address 10.17.13.2 255.255.255.252
 no shutdown
end
```

## Explicación técnica y verificación
Al aplicar `service-policy input PM-COPP` bajo `control-plane`, `R1` intercepta cualquier paquete dirigido al procesador de rutas antes de consumir ciclos de CPU. La clase `CM-ROUTING` protege el plano de control garantizando hasta `500000 bps` para OSPF y BGP sin descartar ráfagas iniciales, mientras `CM-ICMP` y `class-default` limitan ráfagas anómalas o escaneos hacia las IPs del router mediante `exceed-action drop`. Con `show policy-map control-plane` en `R1` se confirman las clases, tasas configuradas y contadores de conformidad/descarte.
