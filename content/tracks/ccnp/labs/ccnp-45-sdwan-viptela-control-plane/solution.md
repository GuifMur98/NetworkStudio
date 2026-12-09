# Solución: Cisco SD-WAN Transport & Control Bring-Up (vBond + vEdge)

## Configuración de WAN-ISP (IOSv)
```cisco
configure terminal
hostname WAN-ISP
!
interface GigabitEthernet0/0
 ip address 172.30.1.1 255.255.255.0
 no shutdown
!
interface GigabitEthernet0/1
 ip address 172.30.2.1 255.255.255.0
 no shutdown
end
```

## Configuración de VBOND1 (Viptela CLI)
```text
config
 system
  host-name         VBOND1
  system-ip         10.255.0.10
  site-id           1
  organization-name NetworkStudio-SDWAN
  vbond 172.30.1.10 local
 !
 vpn 0
  interface ge0/0
   ip address 172.30.1.10/24
   tunnel-interface
    encapsulation ipsec
    allow-service all
   !
   no shutdown
  !
  ip route 0.0.0.0/0 172.30.1.1
 !
commit and-quit
```

## Configuración de VEDGE1 (Viptela CLI)
```text
config
 system
  host-name         VEDGE1
  system-ip         10.255.1.1
  site-id           10
  organization-name NetworkStudio-SDWAN
  vbond 172.30.1.10
 !
 vpn 0
  interface ge0/0
   ip address 172.30.2.10/24
   tunnel-interface
    encapsulation ipsec
    color biz-internet
    allow-service all
   !
   no shutdown
  !
  ip route 0.0.0.0/0 172.30.2.1
 !
commit and-quit
```

## Explicación técnica y verificación
En la arquitectura Cisco SD-WAN (Viptela), `WAN-ISP` proporciona enrutamiento underlay entre las subredes de transporte `172.30.1.0/24` y `172.30.2.0/24`. Tanto `VBOND1` como `VEDGE1` deben compartir exactamente el mismo `organization-name` (`NetworkStudio-SDWAN`) y apuntar al `vbond 172.30.1.10`. En `vpn 0`, la interfaz `ge0/0` de `VEDGE1` habilita `tunnel-interface` con `color biz-internet` para construir su TLOC (Transport Locator) de datos y control. Con `show running-config system` en `VEDGE1` y `ping 172.30.2.10 repeat 3` desde `WAN-ISP` se verifica la identidad y el alcance WAN.
