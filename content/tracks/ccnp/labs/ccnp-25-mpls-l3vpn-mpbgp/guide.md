# MPLS VPN de Capa 3 (L3VPN) con MP-BGP VPNv4

## Objetivos

- Construir un núcleo MPLS LDP sobre OSPF área 0 entre `PE1`, `P1`, `P2` y `PE2` capaz de transportar tráfico etiquetado sin que los routers `P` conozcan las rutas de cliente.
- Configurar instancias de enrutamiento virtual (`vrf definition CUST-A`) con Route Distinguisher (`RD`) y Route Targets (`RT`) de importación/exportación en ambos PE.
- Establecer una sesión iBGP multiprotocolo (`address-family vpnv4`) entre `PE1` y `PE2` con envío de comunidades extendidas para propagar prefijos VPNv4 y etiquetas de servicio.
- Verificar el estado de la sesión VPNv4 y los detalles de la VRF mediante los comandos `show` del evaluador.

## Topología

La topología representa un backbone MPLS de operador en diamante con cuatro routers Cisco IOSv (`vios-l3`):

- **Equipos:** `PE1` (`vios-l3`), `P1` (`vios-l3`), `P2` (`vios-l3`) y `PE2` (`vios-l3`).
- **Enlaces:**
  - `PE1` (`Gi0/0`, puerto `0`) ↔ `P1` (`Gi0/0`, puerto `0`)
  - `PE1` (`Gi0/1`, puerto `1`) ↔ `P2` (`Gi0/0`, puerto `0`)
  - `P1` (`Gi0/1`, puerto `1`) ↔ `PE2` (`Gi0/0`, puerto `0`)
  - `P2` (`Gi0/1`, puerto `1`) ↔ `PE2` (`Gi0/1`, puerto `1`)

## Direccionamiento

| Equipo | Interfaz | Dirección IP / Máscara | Rol / Observación |
| :--- | :--- | :--- | :--- |
| `PE1` | `Gi0/0` / `Lo0` | `10.25.1.1/30` / `10.25.0.1/32` | Hacia `P1 Gi0/0` (`10.25.1.2/30`) / Underlay & MP-BGP |
| `PE1` | `Gi0/1` / `Lo10` (VRF) | `10.25.14.1/30` / `172.16.1.1/24` | Hacia `P2 Gi0/0` / Subred cliente `CUST-A` sitio 1 |
| `P1` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.25.1.2/30` / `10.25.2.1/30` / `10.25.0.2/32` | LSR de núcleo (sin VRF ni BGP) |
| `P2` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.25.14.2/30` / `10.25.3.1/30` / `10.25.0.3/32` | LSR de núcleo (sin VRF ni BGP) |
| `PE2` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.25.2.2/30` / `10.25.3.2/30` / `10.25.0.4/32` | Hacia `P1` y `P2` / Underlay & MP-BGP |
| `PE2` | `Lo10` (VRF) / `Lo1` | `172.16.2.1/24` / `10.25.4.1/30` | Subred cliente `CUST-A` sitio 2 / Ref. lab |

## Tareas

1. **Configurar direccionamiento IP de núcleo y Loopbacks para MPLS VPN de Capa 3 (L3VPN) con MP-BGP VPNv4.**
   - Asigna las direcciones `/30` en las interfaces de tránsito y `Loopback0` `/32` en `PE1`, `P1`, `P2` y `PE2`.
   - Configura OSPF área `0` y MPLS LDP en todas las interfaces del backbone (`Gi0/0` y `Gi0/1`), fijando el LDP Router-ID en `Loopback0`.

2. **Implementar la configuración principal de MP-BGP VPNv4, RD/RT y MPLS L3VPN.**
   - En `PE1` y `PE2`, crea la VRF `CUST-A` con `rd 65000:100`, `route-target export 65000:100`, `route-target import 65000:100` y habilita `address-family ipv4`.
   - Crea interfaces de prueba `Loopback10` asociadas a la VRF `CUST-A` en `PE1` (`172.16.1.1/24`) y `PE2` (`172.16.2.1/24`) para generar prefijos de cliente.
   - Configura `router bgp 65000` en `PE1` y `PE2` estableciendo vecindad iBGP entre sus `Loopback0` (`10.25.0.1` ↔ `10.25.0.4`), activando `address-family vpnv4` con `send-community extended` y anunciando las redes conectadas dentro de `address-family ipv4 vrf CUST-A`.

3. **Validar las tablas de enrutamiento, sesiones y políticas con comandos `show` en el Evaluador.**
   - Confirma que la sesión MP-BGP VPNv4 está levantada y recibiendo prefijos de la VRF remota.
   - Comprueba los atributos RD/RT de la VRF y realiza un `ping vrf CUST-A` desde `PE1` hacia `172.16.2.1`.

## Verificación

Comprueba los resultados antes de presionar **Evaluar Laboratorio**:

- En `PE1`: `show bgp vpnv4 unicast all summary` — debe listar al vecino `10.25.0.4` en estado establecido (prefijos recibidos >= 1). *(50 pts)*
- En `PE1`: `show vrf detail` — debe mostrar la VRF `CUST-A` con su `RD` (`65000:100`) y sus `RT` de exportación e importación. *(50 pts)*
- En `PE1` (adicional): `show ip route vrf CUST-A` y `ping vrf CUST-A 172.16.2.1 source 172.16.1.1` — confirma la tabla de rutas del cliente y la conectividad a través de la pila de dos etiquetas MPLS.

## Preguntas de repaso

- **¿Qué diferencia funcional existe entre el Route Distinguisher (RD) y el Route Target (RT)?**
  El RD desambigua prefijos IPv4 solapados convirtiéndolos en direcciones únicas VPNv4 de 96 bits (`RD + IPv4`), mientras que el RT es una comunidad extendida BGP que controla qué rutas se exportan desde una VRF y qué rutas se importan en otra.

- **¿Por qué los paquetes L3VPN llevan dos etiquetas MPLS al atravesar `P1` y `P2`?**
  La etiqueta externa (de transporte, asignada por LDP) guía el paquete por el núcleo hasta el `PE` de salida sin que los `P` conozcan las rutas del cliente; la etiqueta interna (de servicio/VPN, asignada por MP-BGP) identifica la VRF de destino al llegar al `PE` egresor.

- **¿Qué ocurre si se omite `send-community extended` en la sesión `address-family vpnv4`?**
  Aunque en IOS suele activarse por defecto bajo `vpnv4`, si no se intercambian comunidades extendidas el `PE` remoto nunca recibirá los Route Targets y descartará los prefijos VPNv4 recibidos al no coincidir con ninguna regla de importación de VRF.
