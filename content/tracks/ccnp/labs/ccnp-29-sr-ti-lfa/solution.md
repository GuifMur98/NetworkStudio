# Solución — Segment Routing Fast Reroute (TI-LFA) y SRGB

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
   10.29.0.1/32 index 1 range 1
  exit-address-family
!
interface Loopback0
 ip address 10.29.0.1 255.255.255.255
 ip router isis CORE
!
interface GigabitEthernet0/0
 description Camino primario hacia P1 Gi0/0
 ip address 10.29.1.1 255.255.255.252
 ip router isis CORE
 isis network point-to-point
 isis metric 10 level-2
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Camino respaldo hacia P2 Gi0/0
 ip address 10.29.14.1 255.255.255.252
 ip router isis CORE
 isis network point-to-point
 isis metric 20 level-2
 mpls ip
 no shutdown
!
router isis CORE
 net 49.0001.0000.0000.0001.00
 is-type level-2-only
 metric-style wide
 passive-interface Loopback0
 segment-routing mpls
 fast-reroute per-prefix level-2 all
 fast-reroute ti-lfa level-2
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
   10.29.0.2/32 index 2 range 1
  exit-address-family
!
interface Loopback0
 ip address 10.29.0.2 255.255.255.255
 ip router isis CORE
!
interface GigabitEthernet0/0
 description Hacia PE1 Gi0/0
 ip address 10.29.1.2 255.255.255.252
 ip router isis CORE
 isis network point-to-point
 isis metric 10 level-2
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia PE2 Gi0/0
 ip address 10.29.2.1 255.255.255.252
 ip router isis CORE
 isis network point-to-point
 isis metric 10 level-2
 mpls ip
 no shutdown
!
router isis CORE
 net 49.0001.0000.0000.0002.00
 is-type level-2-only
 metric-style wide
 passive-interface Loopback0
 segment-routing mpls
 fast-reroute per-prefix level-2 all
 fast-reroute ti-lfa level-2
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
   10.29.0.3/32 index 3 range 1
  exit-address-family
!
interface Loopback0
 ip address 10.29.0.3 255.255.255.255
 ip router isis CORE
!
interface GigabitEthernet0/0
 description Hacia PE1 Gi0/1
 ip address 10.29.14.2 255.255.255.252
 ip router isis CORE
 isis network point-to-point
 isis metric 20 level-2
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia PE2 Gi0/1
 ip address 10.29.3.1 255.255.255.252
 ip router isis CORE
 isis network point-to-point
 isis metric 20 level-2
 mpls ip
 no shutdown
!
router isis CORE
 net 49.0001.0000.0000.0003.00
 is-type level-2-only
 metric-style wide
 passive-interface Loopback0
 segment-routing mpls
 fast-reroute per-prefix level-2 all
 fast-reroute ti-lfa level-2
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
   10.29.0.4/32 index 4 range 1
  exit-address-family
!
interface Loopback0
 ip address 10.29.0.4 255.255.255.255
 ip router isis CORE
!
interface Loopback1
 description Prefijo referencia lab
 ip address 10.29.4.1 255.255.255.252
 ip router isis CORE
!
interface GigabitEthernet0/0
 description Hacia P1 Gi0/1
 ip address 10.29.2.2 255.255.255.252
 ip router isis CORE
 isis network point-to-point
 isis metric 10 level-2
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Hacia P2 Gi0/1
 ip address 10.29.3.2 255.255.255.252
 ip router isis CORE
 isis network point-to-point
 isis metric 20 level-2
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
 fast-reroute per-prefix level-2 all
 fast-reroute ti-lfa level-2
end
```

## Explicación técnica

Sobre un núcleo IS-IS Nivel 2 con Segment Routing MPLS y bloque `SRGB 16000–23999`, la activación de `fast-reroute per-prefix level-2 all` y `fast-reroute ti-lfa level-2` instruye al algoritmo SPF de `PE1` a precalcular rutas de respaldo libres de bucles antes de que ocurra cualquier fallo. Al asignar `isis metric 10` al trayecto `PE1–P1–PE2` y `isis metric 20` al trayecto `PE1–P2–PE2`, `P1` queda seleccionado como único siguiente salto primario para `10.29.0.4/32` (coste 20), mientras `P2` (coste 40) cumple la condición de *Loop-Free Alternate* porque su distancia a `PE2` (20) es estrictamente menor que atravesar de regreso a `PE1` (20 + 20 = 40). En consecuencia, IOS instala el `Repair Path` directamente en la RIB y la FIB (`show ip route` muestra `Repair Path: 10.29.14.2, via GigabitEthernet0/1`), garantizando una recuperación de plano de datos inferior a 50 ms ante la caída de `Gi0/0`.

## Verificación esperada

```text
PE1# show ip route 10.29.0.4
Routing entry for 10.29.0.4/32
  Known via "isis", distance 115, metric 20, type level-2
  Redistributing via isis CORE
  Last update from 10.29.1.2 on GigabitEthernet0/0, 00:02:14 ago
  Routing Descriptor Blocks:
  * 10.29.1.2, from 10.29.0.4, 00:02:14 ago, via GigabitEthernet0/0
      Route metric is 20, traffic share count is 1
      Repair Path: 10.29.14.2, via GigabitEthernet0/1
```
