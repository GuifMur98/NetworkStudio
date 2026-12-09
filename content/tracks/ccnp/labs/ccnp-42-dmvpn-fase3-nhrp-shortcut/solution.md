# Solución: DMVPN Fase 3 con Sumarización NHRP Redirect y Shortcut

## Configuración de ISP (Underlay)
```cisco
configure terminal
hostname ISP
interface GigabitEthernet0/0
 ip address 198.51.100.254 255.255.255.0
 no shutdown
end
```

## Configuración de HUB
```cisco
configure terminal
hostname HUB
!
interface Loopback0
 ip address 10.1.0.1 255.255.255.0
!
interface GigabitEthernet0/0
 ip address 198.51.100.1 255.255.255.0
 no shutdown
!
interface Tunnel0
 ip address 172.16.0.1 255.255.255.0
 no ip redirects
 ip nhrp network-id 30
 ip nhrp map multicast dynamic
 ip nhrp redirect
 ip summary-address eigrp 100 10.0.0.0 255.0.0.0
 tunnel source GigabitEthernet0/0
 tunnel mode gre multipoint
!
router eigrp 100
 network 172.16.0.0 0.0.0.255
 network 10.1.0.0 0.0.0.255
end
```

## Configuración de SPOKE1 y SPOKE2
```cisco
! --- SPOKE1 ---
configure terminal
hostname SPOKE1
interface Loopback0
 ip address 10.11.0.1 255.255.255.0
interface GigabitEthernet0/0
 ip address 198.51.100.11 255.255.255.0
 no shutdown
interface Tunnel0
 ip address 172.16.0.11 255.255.255.0
 no ip redirects
 ip nhrp network-id 30
 ip nhrp map 172.16.0.1 198.51.100.1
 ip nhrp map multicast 198.51.100.1
 ip nhrp nhs 172.16.0.1
 ip nhrp shortcut
 ip nhrp redirect
 tunnel source GigabitEthernet0/0
 tunnel mode gre multipoint
router eigrp 100
 network 172.16.0.0 0.0.0.255
 network 10.11.0.0 0.0.0.255
end

! --- SPOKE2 ---
configure terminal
hostname SPOKE2
interface Loopback0
 ip address 10.12.0.1 255.255.255.0
interface GigabitEthernet0/0
 ip address 198.51.100.12 255.255.255.0
 no shutdown
interface Tunnel0
 ip address 172.16.0.12 255.255.255.0
 no ip redirects
 ip nhrp network-id 30
 ip nhrp map 172.16.0.1 198.51.100.1
 ip nhrp map multicast 198.51.100.1
 ip nhrp nhs 172.16.0.1
 ip nhrp shortcut
 ip nhrp redirect
 tunnel source GigabitEthernet0/0
 tunnel mode gre multipoint
router eigrp 100
 network 172.16.0.0 0.0.0.255
 network 10.12.0.0 0.0.0.255
end
```

## Explicación técnica y verificación
DMVPN Fase 3 combina `ip summary-address eigrp 100 10.0.0.0 255.0.0.0` en el Hub con `ip nhrp redirect` en el Hub y `ip nhrp shortcut` en ambos Spokes. Inicialmente `SPOKE1` envía tráfico hacia `SPOKE2` pasando por `HUB` debido a la ruta sumarizada; `HUB` envía una indicación NHRP que provoca la resolución directa entre `198.51.100.11` y `198.51.100.12` sin intervención adicional de EIGRP. Mediante `show dmvpn`, `show running-config interface Tunnel0` y `show ip eigrp neighbors` se confirma la operación completa.
