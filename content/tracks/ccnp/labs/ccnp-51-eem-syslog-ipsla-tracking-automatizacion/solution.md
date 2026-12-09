# Solución — Automatización en Caja con EEM, Syslog, IP SLA y Object Tracking

## Configuración completa de `R1`

```cisco
configure terminal
hostname R1
!
interface Loopback0
 ip address 10.51.0.1 255.255.255.255
!
interface GigabitEthernet0/0
 description WAN-PRIMARY [OPERATIVA]
 ip address 10.51.1.1 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 description WAN-BACKUP via R2
 ip address 10.51.2.1 255.255.255.252
 no shutdown
!
ip sla 1
 icmp-echo 10.51.1.2 source-interface GigabitEthernet0/0
 timeout 2000
 frequency 5
ip sla schedule 1 life forever start-time now
!
track 1 ip sla 1 reachability
 delay down 5 up 10
!
ip route 0.0.0.0 0.0.0.0 10.51.1.2 track 1
ip route 0.0.0.0 0.0.0.0 10.51.2.2 200
!
event manager applet EEM-WAN-DOWN
 event track 1 state down
 action 1.0 syslog priority critical msg "EEM-ALERTA: Track 1 DOWN - Conmutando salida por R2 (10.51.2.2)"
 action 2.0 cli command "enable"
 action 2.1 cli command "configure terminal"
 action 2.2 cli command "interface GigabitEthernet0/0"
 action 2.3 cli command "description WAN-PRIMARY [CAIDA DETECTADA POR IP SLA]"
 action 2.4 cli command "end"
!
event manager applet EEM-WAN-UP
 event track 1 state up
 action 1.0 syslog priority informational msg "EEM-RECUPERACION: Track 1 UP - Restaurando salida primaria via ISP1"
 action 2.0 cli command "enable"
 action 2.1 cli command "configure terminal"
 action 2.2 cli command "interface GigabitEthernet0/0"
 action 2.3 cli command "description WAN-PRIMARY [OPERATIVA]"
 action 2.4 cli command "end"
end
```

## Configuración completa de `ISP1` y `R2`

```cisco
! --- ISP1 ---
configure terminal
hostname ISP1
interface Loopback0
 ip address 198.51.100.1 255.255.255.255
!
interface GigabitEthernet0/0
 ip address 10.51.1.2 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 ip address 10.51.12.1 255.255.255.252
 no shutdown
!
ip route 10.51.0.1 255.255.255.255 10.51.1.1
ip route 10.51.0.1 255.255.255.255 10.51.12.2 200
end

! --- R2 ---
configure terminal
hostname R2
interface Loopback0
 ip address 10.51.0.2 255.255.255.255
!
interface GigabitEthernet0/0
 ip address 10.51.2.2 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 ip address 10.51.12.2 255.255.255.252
 no shutdown
!
ip route 198.51.100.1 255.255.255.255 10.51.12.1
ip route 10.51.0.1 255.255.255.255 10.51.2.1
end
```

## Explicación técnica y verificación esperada

La sonda `ip sla 1` envía peticiones ICMP Echo cada 5 segundos hacia `10.51.1.2` forzando salida por `Gi0/0`. El objeto `track 1` monitoriza esa alcanzabilidad y gobierna tanto la permanencia de la ruta por defecto primaria (`AD 1`) como la activación de los applets EEM. Cuando `ISP1` deja de responder, `track 1` cambia a `Down`, la ruta flotante por `10.51.2.2` (`AD 200`) entra en la RIB y el applet `EEM-WAN-DOWN` actualiza automáticamente la descripción de `Gi0/0` dejando constancia en el registro `syslog`.

Salidas de verificación esperadas en `R1`:

```text
R1# show event manager policy registered
No.  Class     Type    Event Type          Trap  Time Registered           Name
1    applet    user    track               Off   ...                       EEM-WAN-DOWN
 object 1 state down
2    applet    user    track               Off   ...                       EEM-WAN-UP
 object 1 state up

R1# show track 1
Track 1
  IP SLA 1 reachability
  Reachability is Up
    1 change, last change 00:01:12
  Delay up 10 secs, down 5 secs
  Latest operation return code: OK

R1# show ip route
S*    0.0.0.0/0 [1/0] via 10.51.1.2
```
