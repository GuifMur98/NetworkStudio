# Solución: Espejado de tráfico con SPAN y RSPAN

## Configuración de SW1 (Origen RSPAN)
```cisco
configure terminal
hostname SW1
!
vlan 900
 name RSPAN_MON
 remote-span
!
interface Gi0/1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk allowed vlan add 900
 no shutdown
!
interface Loopback0
 ip address 10.16.1.1 255.255.255.252
!
monitor session 1 source interface Gi0/0 both
monitor session 1 destination remote vlan 900
end
```

## Configuración de SW2 (Destino RSPAN)
```cisco
configure terminal
hostname SW2
!
vlan 900
 name RSPAN_MON
 remote-span
!
interface Gi0/1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk allowed vlan add 900
 no shutdown
!
interface Loopback0
 ip address 10.16.2.1 255.255.255.252
!
monitor session 1 source remote vlan 900
monitor session 1 destination interface Gi0/2
end
```

## Explicación técnica y verificación
La configuración de `vlan 900` con el atributo `remote-span` deshabilita el aprendizaje MAC en dicha VLAN para que las tramas replicadas puedan viajar por el enlace trunk `Gi0/1` sin contaminar las tablas CAM. En `SW1`, `monitor session 1` captura todo el tráfico entrante y saliente (`both`) de `Gi0/0` y lo inyecta en la VLAN `900`. En `SW2`, la sesión complementaria extrae las tramas de la VLAN `900` y las entrega al puerto `Gi0/2` conectado al analizador. Al ejecutar `show monitor session 1` en `SW1`, se valida `Session 1` activa con destino remoto `900`.
