# Solución: QoS con MQC: marca en la LAN y prioriza LLQ en la WAN

## Configuración de R1
```cisco
configure terminal
hostname R1
!
class-map match-any CM-VOZ
 match dscp ef
class-map match-any CM-DATOS
 match dscp af21
!
policy-map PM-WAN-OUT
 class CM-VOZ
  priority percent 20
 class CM-DATOS
  bandwidth percent 40
 class class-default
  fair-queue
!
interface Loopback0
 ip address 10.11.1.1 255.255.255.252
!
interface Gi0/0
 ip address 10.11.12.1 255.255.255.252
 service-policy output PM-WAN-OUT
 no shutdown
!
interface Gi0/1
 ip address 10.11.13.1 255.255.255.252
 no shutdown
end
```

## Configuración de R2 y R3
```cisco
! --- R2 ---
configure terminal
hostname R2
interface Loopback0
 ip address 10.11.2.1 255.255.255.252
interface Gi0/0
 ip address 10.11.12.2 255.255.255.252
 no shutdown
interface Gi0/1
 ip address 10.11.23.1 255.255.255.252
 no shutdown
end

! --- R3 ---
configure terminal
hostname R3
interface Loopback0
 ip address 10.11.3.1 255.255.255.252
interface Gi0/0
 ip address 10.11.23.2 255.255.255.252
 no shutdown
interface Gi0/1
 ip address 10.11.13.2 255.255.255.252
 no shutdown
end
```

## Explicación técnica y verificación
El enfoque Modular QoS CLI (MQC) separa la clasificación del tráfico (`class-map`), la definición de acciones de encolamiento (`policy-map`) y la aplicación física (`service-policy output`). En `R1`, `CM-VOZ` identifica paquetes marcados con DSCP `EF` (46) y los asigna a una cola LLQ (`priority percent 20`) para garantizar mínimo retardo y variación. `CM-DATOS` reserva un mínimo del 40 % del enlace mediante CBWFQ para tráfico `AF21`, mientras `class-default` emplea WFQ (`fair-queue`) para distribuir equitativamente el tráfico best-effort. Al ejecutar `show policy-map` en `R1`, se confirma la política `PM-WAN-OUT` con su cola `priority`.
