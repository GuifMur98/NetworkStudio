# Solución — Segment Routing (SR-MPLS) con IS-IS y Prefix-SID

## Configuración completa por dispositivo

### PE1

```cisco
configure terminal
hostname PE1
ip cef
mpls ip
!
segment-routing mpls
 global-block 16000 23999
 connected-prefix-sid-map
  address-family ipv4
   10.28.0.1/32 index 1 range 1
  exit-address-family
!
interface Loopback0
 ip address 10.28.0.1 255.255.255.255
 ip router isis CORE
!
interface GigabitEthernet0/0
 description Hacia P1 Gi0/0
 ip address 10.28.1.1 255.255.255.252
 ip router isis CORE
 isis network point-to-point
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia P2 Gi0/0
 ip address 10.28.14.1 255.255.255.252
 ip router isis CORE
 isis network point-to-point
 mpls ip
 no shutdown
!
router isis CORE
 net 49.0001.0000.0000.0001.00
 is-type level-2-only
 metric-style wide
 passive-interface Loopback0
 segment-routing mpls
end
```

### P1

```cisco
configure terminal
hostname P1
ip cef
mpls ip
!
segment-routing mpls
 global-block 16000 23999
 connected-prefix-sid-map
  address-family ipv4
   10.28.0.2/32 index 2 range 1
  exit-address-family
!
interface Loopback0
 ip address 10.28.0.2 255.255.255.255
 ip router isis CORE
!
interface GigabitEthernet0/0
 description Hacia PE1 Gi0/0
 ip address 10.28.1.2 255.255.255.252
 ip router isis CORE
 isis network point-to-point
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia PE2 Gi0/0
 ip address 10.28.2.1 255.255.255.252
 ip router isis CORE
 isis network point-to-point
 mpls ip
 no shutdown
!
router isis CORE
 net 49.0001.0000.0000.0002.00
 is-type level-2-only
 metric-style wide
 passive-interface Loopback0
 segment-routing mpls
end
```

### P2

```cisco
configure terminal
hostname P2
ip cef
mpls ip
!
segment-routing mpls
 global-block 16000 23999
 connected-prefix-sid-map
  address-family ipv4
   10.28.0.3/32 index 3 range 1
  exit-address-family
!
interface Loopback0
 ip address 10.28.0.3 255.255.255.255
 ip router isis CORE
!
interface GigabitEthernet0/0
 description Hacia PE1 Gi0/1
 ip address 10.28.14.2 255.255.255.252
 ip router isis CORE
 isis network point-to-point
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia PE2 Gi0/1
 ip address 10.28.3.1 255.255.255.252
 ip router isis CORE
 isis network point-to-point
 mpls ip
 no shutdown
!
router isis CORE
 net 49.0001.0000.0000.0003.00
 is-type level-2-only
 metric-style wide
 passive-interface Loopback0
 segment-routing mpls
end
```

### PE2

```cisco
configure terminal
hostname PE2
ip cef
mpls ip
!
segment-routing mpls
 global-block 16000 23999
 connected-prefix-sid-map
  address-family ipv4
   10.28.0.4/32 index 4 range 1
  exit-address-family
!
interface Loopback0
 ip address 10.28.0.4 255.255.255.255
 ip router isis CORE
!
interface Loopback1
 description Prefijo referencia lab
 ip address 10.28.4.1 255.255.255.252
 ip router isis CORE
!
interface GigabitEthernet0/0
 description Hacia P1 Gi0/1
 ip address 10.28.2.2 255.255.255.252
 ip router isis CORE
 isis network point-to-point
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia P2 Gi0/1
 ip address 10.28.3.2 255.255.255.252
 ip router isis CORE
 isis network point-to-point
 mpls ip
 no shutdown
!
router isis CORE
 net 49.0001.0000.0000.0004.00
 is-type level-2-only
 metric-style wide
 passive-interface Loopback0
 passive-interface Loopback1
 segment-routing mpls
end
```

## Explicación técnica

Segment Routing MPLS unifica la distribución de rutas y la señalización de etiquetas dentro del propio IGP sin necesidad de ejecutar LDP. Al configurar `router isis CORE` en modo `level-2-only` con `metric-style wide`, los routers pueden intercambiar las extensiones SR-MPLS dentro de sus LSPs. El bloque global `segment-routing mpls` reserva el rango `SRGB 16000–23999` de forma uniforme en todos los nodos y vincula cada `Loopback0` `/32` a un índice único (`1` a `4`), de modo que cada router calcula la misma etiqueta de reenvío (`16001` a `16004`) para alcanzar cualquier destino del dominio. Al activar `segment-routing mpls` bajo el proceso IS-IS, `P1` levanta adyacencias `L2` con `PE1` y `PE2` e instala las etiquetas en la LFIB, cumpliendo las verificaciones `show isis neighbors` y `show segment-routing mpls state`.

## Verificación esperada

```text
P1# show isis neighbors
Tag CORE:
System Id      Type Interface   IP Address      State Holdtime Circuit Id
PE1            L2   Gi0/0       10.28.1.1       UP    26       01
PE2            L2   Gi0/1       10.28.2.2       UP    24       01

P1# show segment-routing mpls state
Segment Routing MPLS State: Enabled
SRGB: 16000 - 23999
```
