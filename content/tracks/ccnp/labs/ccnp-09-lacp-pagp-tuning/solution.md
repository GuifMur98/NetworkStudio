# Solución: EtherChannel LACP: load-balancing y fast-rate

## Configuración de SW1
```cisco
configure terminal
hostname SW1
!
port-channel load-balance src-dst-ip
!
interface range Gi0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 channel-group 1 mode active
 lacp rate fast
 no shutdown
!
interface Port-channel1
 switchport trunk encapsulation dot1q
 switchport mode trunk
!
interface Loopback0
 ip address 10.9.1.1 255.255.255.252
end
```

## Configuración de SW2
```cisco
configure terminal
hostname SW2
!
port-channel load-balance src-dst-ip
!
interface range Gi0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 channel-group 1 mode active
 lacp rate fast
 no shutdown
!
interface Port-channel1
 switchport trunk encapsulation dot1q
 switchport mode trunk
!
interface Loopback0
 ip address 10.9.2.1 255.255.255.252
end
```

## Explicación técnica y verificación
Al configurar `channel-group 1 mode active` en ambos switches, `SW1` y `SW2` intercambian mensajes LACPDU para negociar el agregado lógico `Port-channel1` (`Po1`). El parámetro `lacp rate fast` cambia el intervalo de envío a 1 segundo, reduciendo el tiempo de convergencia ante fallos silenciosos de capa física de 90 segundos a 3 segundos. El comando global `port-channel load-balance src-dst-ip` calcula el hash CEF/L2 usando las direcciones IP origen y destino, distribuyendo múltiples sesiones entre `Gi0/0` y `Gi0/1`. Con `show etherchannel summary` en `SW1` se valida el flag `SU` en `Po1` y `(P)` en ambos enlaces miembro.
