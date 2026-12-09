# Desafío Integrador SPCOR: Núcleo MPLS + L3VPN + SR + BFD

## Objetivos
- Desplegar un núcleo Service Provider MPLS mediante LDP (`mpls ip`) sobre enlaces IGP OSPF redundantes (`PE1`, `P1`, `P2`, `PE2`).
- Integrar detección rápida de fallos `BFD` en las interfaces de núcleo para lograr conmutación sub-segundo en el plano de transporte.
- Configurar una instancia L3VPN (`vrf definition SPCOR-CORP`) con `rd 65000:999` y `route-target both 65000:999` en los routers PE.
- Intercambiar prefijos VPNv4 entre `PE1` y `PE2` mediante MP-BGP y validar adyacencias LDP y VRF.

## Topología
```text
          +-------+
          |  P1   | (LSR / Core MPLS)
          |vios-l3|
          +-------+
         /         \
+-------+           +-------+
|  PE1  |           |  PE2  |
|vios-l3|           |vios-l3|
+-------+           +-------+
         \         /
          +-------+
          |  P2   | (LSR / Core MPLS)
          |vios-l3|
          +-------+
```

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Rol SPCOR |
| :--- | :--- | :--- | :--- |
| PE1 | Gi0/0 / Lo0 | `10.34.1.1/30` (`10.34.1.1/32` LDP ID) | Edge PE1 con VRF `SPCOR-CORP`, MP-BGP y BFD |
| P1 | Gi0/0 / Lo0 | `10.34.2.1/30` | Router P1 con MPLS LDP y BFD |
| P2 | Gi0/0 / Lo0 | `10.34.3.1/30` | Router P2 con MPLS LDP y BFD |
| PE2 | Gi0/0 / Lo0 | `10.34.4.1/30` | Edge PE2 con VRF `SPCOR-CORP` y MP-BGP |

## Tareas
1. Configura las Loopbacks (`/32` para LDP/MP-BGP) y enlaces físicos en `PE1`, `P1`, `P2` y `PE2` bajo `router ospf 1` Área 0 con `bfd all-interfaces`.
2. Habilita `bfd interval 150 min_rx 150 multiplier 3` y `mpls ip` en todas las interfaces de núcleo (`Gi0/0` y `Gi0/1`), además de `mpls ip` global y `mpls ldp router-id Loopback0 force`.
3. En `PE1` y `PE2`, crea `vrf definition SPCOR-CORP` con `rd 65000:999` y `route-target both 65000:999` bajo `address-family ipv4`.
4. Configura MP-BGP (`address-family vpnv4`) entre las Loopbacks de `PE1` y `PE2` con `send-community extended`, redistribuyendo las subredes conectadas de `SPCOR-CORP`.
5. Verifica las sesiones LDP activas y el estado de la VRF en `PE1`.

## Verificación
- Ejecuta `show mpls ldp neighbor` en `PE1` y confirma las sesiones establecidas (`Peer LDP Ident`, estado `Oper`).
- Ejecuta `show vrf` en `PE1` para validar que `SPCOR-CORP` figura con su `RD 65000:999`.
- Ejecuta `show bfd neighbors` y `show bgp vpnv4 unicast all summary` para comprobar el plano de control integrado.

## Preguntas de repaso
1. **¿Por qué MPLS LDP requiere que las Loopbacks de transporte tengan máscara `/32` en OSPF?**  
   En OSPF, por defecto una interfaz Loopback se anuncia como `/32` salvo que sea `point-to-point`; LDP anuncia etiquetas asociadas exactamente al prefijo de tabla de enrutamiento, por lo que una discrepancia de máscara rompe el LSP extremo a extremo.
2. **¿Qué función cumplen `RD` y `Route-Target` dentro de `vrf definition SPCOR-CORP`?**  
   El `RD` (`65000:999`) convierte un prefijo IPv4 en un prefijo único VPNv4 para evitar solapamientos en BGP, mientras que `route-target` (`65000:999`) controla qué VRF importa o exporta las rutas.
3. **¿Cómo complementa Segment Routing (SR-MPLS) al núcleo LDP tradicional?**  
   Segment Routing elimina la necesidad de señalización LDP/RSVP por salto codificando la ruta mediante SIDs anunciados directamente por el IGP (OSPF/IS-IS) y permite ingeniería de tráfico (SR-TE) sin mantener estado por flujo en los nodos `P`.
