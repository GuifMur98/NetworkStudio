# Solución — IS-IS Multiárea, Wide Metrics, DIS Tuning y Route Leaking L2→L1

## Configuración completa de `R1` (Area 49.0001 · Level 1)

```cisco
configure terminal
hostname R1
!
interface Loopback0
 ip address 10.52.1.1 255.255.255.255
 ip router isis CORE
!
interface GigabitEthernet0/0
 ip address 10.52.12.1 255.255.255.252
 ip router isis CORE
 isis circuit-type level-1
 no shutdown
!
router isis CORE
 net 49.0001.0105.2000.0001.00
 is-type level-1
 metric-style wide
 passive-interface Loopback0
 log-adjacency-changes
end
```

## Configuración completa de `R2` (Area 49.0001 · Level 1-2 · DIS + Route Leaking)

```cisco
configure terminal
hostname R2
!
ip prefix-list LEAK_L2_TO_L1 seq 10 permit 10.52.4.4/32
!
route-map RM_LEAK_L2_L1 permit 10
 match ip address prefix-list LEAK_L2_TO_L1
!
interface Loopback0
 ip address 10.52.2.2 255.255.255.255
 ip router isis CORE
!
interface GigabitEthernet0/0
 ip address 10.52.12.2 255.255.255.252
 ip router isis CORE
 isis circuit-type level-1
 isis priority 100 level-1
 no shutdown
!
interface GigabitEthernet0/1
 ip address 10.52.23.1 255.255.255.252
 ip router isis CORE
 isis circuit-type level-2-only
 isis network point-to-point
 no shutdown
!
router isis CORE
 net 49.0001.0105.2000.0002.00
 is-type level-1-2
 metric-style wide
 passive-interface Loopback0
 log-adjacency-changes
 redistribute isis ip level-2 into level-1 route-map RM_LEAK_L2_L1
end
```

## Configuración completa de `R3` y `R4` (Area 49.0002 · Level 2-only)

```cisco
! --- R3 ---
configure terminal
hostname R3
!
interface Loopback0
 ip address 10.52.3.3 255.255.255.255
 ip router isis CORE
!
interface GigabitEthernet0/0
 ip address 10.52.23.2 255.255.255.252
 ip router isis CORE
 isis network point-to-point
 no shutdown
!
interface GigabitEthernet0/1
 ip address 10.52.34.1 255.255.255.252
 ip router isis CORE
 isis network point-to-point
 no shutdown
!
router isis CORE
 net 49.0002.0105.2000.0003.00
 is-type level-2-only
 metric-style wide
 passive-interface Loopback0
 log-adjacency-changes
end

! --- R4 ---
configure terminal
hostname R4
!
interface Loopback0
 ip address 10.52.4.4 255.255.255.255
 ip router isis CORE
!
interface GigabitEthernet0/0
 ip address 10.52.34.2 255.255.255.252
 ip router isis CORE
 isis network point-to-point
 no shutdown
!
router isis CORE
 net 49.0002.0105.2000.0004.00
 is-type level-2-only
 metric-style wide
 passive-interface Loopback0
 log-adjacency-changes
end
```

## Explicación técnica y verificación esperada

`R1` y `R2` comparten el `Area ID 49.0001` y forman una adyacencia `L1` en `Gi0/0`, donde `R2` asume el rol de DIS al tener `isis priority 100 level-1` (frente al valor `64` por defecto de `R1`). Entre `R2` y `R3` el `Area ID` cambia (`49.0001` vs `49.0002`), por lo que la adyacencia sube únicamente como `L2` sobre enlace `point-to-point`. Gracias a `metric-style wide`, todos los nodos intercambian TLVs extendidos (TLV `135`/`22`). Finalmente, `redistribute isis ip level-2 into level-1 route-map RM_LEAK_L2_L1` en `R2` inyecta específicamente `10.52.4.4/32` desde el Backbone hacia `R1` como ruta inter-área (`i ia`).

```text
R2# show isis neighbors
System Id      Type Interface   IP Address      State Holdtime Circuit Id
R1             L1   Gi0/0       10.52.12.1      UP    9        R2.01
R3             L2   Gi0/1       10.52.23.2      UP    25       00

R1# show ip route isis
i*L1  0.0.0.0/0 [115/10] via 10.52.12.2, GigabitEthernet0/0
i ia  10.52.4.4/32 [115/40] via 10.52.12.2, GigabitEthernet0/0

R2# show clns protocol
IS-IS Router: CORE
  System Id: 0105.2000.0002.00  IS-Type: level-1-2
  Manual area address(es):
        49.0001
  Generate wide metrics:   level-1-2
  Accept wide metrics:     level-1-2
```
