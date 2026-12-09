# Solución: QoS de Operador: Hierarchical QoS (HQoS) y MPLS EXP

## Configuración de PE1
```cisco
configure terminal
hostname PE1
!
class-map match-any CM-EXP-VOZ
 match mpls experimental topmost 5
 match dscp ef
!
policy-map CHILD-LLQ
 class CM-EXP-VOZ
  priority percent 20
 class class-default
  fair-queue
!
policy-map PARENT-SHAPE
 class class-default
  shape average 10000000
  service-policy CHILD-LLQ
!
interface Loopback0
 ip address 10.31.1.1 255.255.255.252
!
interface Gi0/0
 ip address 10.31.12.1 255.255.255.252
 service-policy output PARENT-SHAPE
 no shutdown
!
interface Gi0/1
 ip address 10.31.13.1 255.255.255.252
 no shutdown
end
```

## Configuración de P1, P2 y PE2
```cisco
! --- P1 ---
configure terminal
hostname P1
interface Loopback0
 ip address 10.31.2.1 255.255.255.252
interface Gi0/0
 ip address 10.31.12.2 255.255.255.252
 no shutdown
interface Gi0/1
 ip address 10.31.24.1 255.255.255.252
 no shutdown
end

! --- P2 ---
configure terminal
hostname P2
interface Loopback0
 ip address 10.31.3.1 255.255.255.252
interface Gi0/0
 ip address 10.31.13.2 255.255.255.252
 no shutdown
interface Gi0/1
 ip address 10.31.34.1 255.255.255.252
 no shutdown
end

! --- PE2 ---
configure terminal
hostname PE2
interface Loopback0
 ip address 10.31.4.1 255.255.255.252
interface Gi0/0
 ip address 10.31.24.2 255.255.255.252
 no shutdown
interface Gi0/1
 ip address 10.31.34.2 255.255.255.252
 no shutdown
end
```

## Explicación técnica y verificación
HQoS permite aplicar un límite agregado de 10 Mbps mediante `PARENT-SHAPE` (`shape average 10000000`) sobre la interfaz física Gigabit, generando un punto de contrapresión lógica donde `CHILD-LLQ` puede ejecutar encolamiento estricto para tráfico `EF`/`EXP 5` y `fair-queue` para el resto de flujos. Sin la política padre, una subinterfaz o puerto Gigabit nunca entraría en congestión a 10 Mbps y las colas de prioridad no tendrían efecto real. Con `show policy-map` en `PE1` se validan ambos mapas `PARENT-SHAPE` y `CHILD-LLQ`.
