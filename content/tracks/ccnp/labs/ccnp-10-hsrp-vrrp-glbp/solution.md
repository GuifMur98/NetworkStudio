# Solución: Redundancia FHRP: HSRPv2 y VRRPv3 con Track de Uplink

## Configuración de R1
```cisco
configure terminal
hostname R1
!
track 10 interface Gi0/1 line-protocol
!
interface Loopback0
 ip address 10.10.1.1 255.255.255.252
!
interface Gi0/0
 ip address 192.168.10.2 255.255.255.0
 standby version 2
 standby 10 ip 192.168.10.1
 standby 10 priority 120
 standby 10 preempt
 standby 10 track 10 decrement 30
 no shutdown
!
interface Gi0/1
 ip address 10.10.13.1 255.255.255.252
 no shutdown
end
```

## Configuración de R2
```cisco
configure terminal
hostname R2
!
interface Loopback0
 ip address 10.10.2.1 255.255.255.252
!
interface Gi0/0
 ip address 10.10.12.2 255.255.255.252
 no shutdown
!
interface Gi0/1
 ip address 10.10.23.1 255.255.255.252
 no shutdown
end
```

## Configuración de R3
```cisco
configure terminal
hostname R3
!
interface Loopback0
 ip address 10.10.3.1 255.255.255.252
!
interface Gi0/0
 ip address 192.168.10.3 255.255.255.0
 standby version 2
 standby 10 ip 192.168.10.1
 standby 10 priority 100
 standby 10 preempt
 no shutdown
!
interface Gi0/1
 ip address 10.10.13.2 255.255.255.252
 no shutdown
end
```

## Explicación técnica y verificación
Con HSRPv2 habilitado en `Gi0/0`, `R1` inicia con prioridad `120` y asume el rol `Active` para el grupo `10` (`192.168.10.1`), mientras `R3` permanece como `Standby` con prioridad `100`. El objeto `track 10` monitoriza `Gi0/1 line-protocol`: si el enlace de salida cae, HSRP resta `30` puntos a `R1` (bajando a `90`), y gracias a `preempt` en `R3`, este toma inmediatamente el reenvío de la puerta de enlace virtual. Al ejecutar `show standby brief` en `R1` en condiciones nominales, se observa el grupo `10` en estado `Active`.
