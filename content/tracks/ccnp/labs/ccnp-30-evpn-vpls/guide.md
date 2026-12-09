# Servicios L2VPN de Operador: VPLS y EVPN

## Objetivos

- Configurar el núcleo de transporte MPLS LDP sobre OSPF área 0 entre `PE1`, `P1`, `P2` y `PE2`.
- Implementar una instancia de servicio L2VPN multipunto VPLS (`l2vpn vfi context`) sobre `PE1` y `PE2` empleando pseudowires MPLS encapsulados entre sus direcciones `Loopback0`.
- Asociar interfaces de acceso de cliente (*Attachment Circuits*) mediante `service instance` Ethernet y `bridge-domain` para conmutar tramas de Capa 2 de forma transparente sobre el núcleo MPLS.
- Verificar la configuración VFI/L2VPN y contrastar los mecanismos de plano de control de VPLS frente a BGP EVPN.

## Topología

La topología mantiene el núcleo de cuatro routers Cisco IOSv (`vios-l3`) en diamante actuando como red de transporte MPLS para servicios L2VPN:

- **Equipos:** `PE1` (`vios-l3`), `P1` (`vios-l3`), `P2` (`vios-l3`) y `PE2` (`vios-l3`).
- **Enlaces:**
  - `PE1` (`Gi0/0`, puerto `0`) ↔ `P1` (`Gi0/0`, puerto `0`)
  - `PE1` (`Gi0/1`, puerto `1`) ↔ `P2` (`Gi0/0`, puerto `0`)
  - `P1` (`Gi0/1`, puerto `1`) ↔ `PE2` (`Gi0/0`, puerto `0`)
  - `P2` (`Gi0/1`, puerto `1`) ↔ `PE2` (`Gi0/1`, puerto `1`)

## Direccionamiento

| Equipo | Interfaz | Dirección IP / Máscara | Rol / Observación |
| :--- | :--- | :--- | :--- |
| `PE1` | `Gi0/0` / `Lo0` | `10.30.1.1/30` / `10.30.0.1/32` | Hacia `P1 Gi0/0` (`10.30.1.2/30`) / Endpoint Pseudowire |
| `PE1` | `Gi0/1` | `10.30.14.1/30` | Hacia `P2 Gi0/0` (`10.30.14.2/30`) |
| `P1` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.30.1.2/30` / `10.30.2.1/30` / `10.30.0.2/32` | LSR de núcleo (`OSPF 1` + LDP) |
| `P2` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.30.14.2/30` / `10.30.3.1/30` / `10.30.0.3/32` | LSR de núcleo (`OSPF 1` + LDP) |
| `PE2` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.30.2.2/30` / `10.30.3.2/30` / `10.30.0.4/32` | Hacia `P1` y `P2` / Endpoint Pseudowire |
| `PE2` | `Loopback1` (ref.) | `10.30.4.1/30` | Prefijo de referencia de borde en `PE2` |

## Tareas

1. **Configurar direccionamiento IP de núcleo y Loopbacks para Servicios L2VPN de Operador: VPLS y EVPN.**
   - Configura las interfaces `/30` y `Loopback0` `/32` en `PE1`, `P1`, `P2` y `PE2`.
   - Levanta OSPF área 0 y MPLS LDP en todas las interfaces de tránsito del backbone, fijando el LDP Router-ID en `Loopback0`.

2. **Implementar la configuración principal de L2VPN, EVPN y Pseudowire.**
   - En `PE1`, crea el contexto VFI `VPLS-PE1-CORP` (incluyendo el identificador de nodo en el nombre de instancia) con `vpn id 100` y declara el vecino remoto `PE2` (`10.30.0.4`) con `encapsulation mpls`.
   - En `PE2`, configura el contexto VFI homólogo apuntando hacia `10.30.0.1` con `vpn id 100` y `encapsulation mpls`.
   - Vincula el contexto VFI a un `bridge-domain 100` (junto con una `service instance` Ethernet o interfaz virtual BDI según soporte de plataforma) y verifica el plano de control targeted LDP / L2VPN.

3. **Validar las tablas de enrutamiento, sesiones y políticas con comandos `show` en el Evaluador.**
   - Comprueba la configuración L2VPN/VFI activa en `PE1` y verifica las sesiones LDP dirigidas (*targeted*) hacia `PE2`.
   - Ejecuta **Evaluar Laboratorio** tras validar la presencia del contexto `l2vpn vfi`.

## Verificación

Ejecuta los siguientes comandos en consola antes de pulsar **Evaluar Laboratorio**:

- En `PE1`: `show running-config | include l2vpn|vfi` — debe mostrar la línea de definición `l2vpn vfi context` conteniendo `PE1` (por ejemplo `l2vpn vfi context VPLS-PE1-CORP`). *(100 pts)*
- En `PE1` (adicional): `show l2vpn vfi` y `show mpls ldp neighbor` — confirman el estado del contexto VFI, el `vpn id 100` y la sesión LDP dirigida con `10.30.0.4`.

## Preguntas de repaso

- **¿Qué diferencia fundamental existe entre el aprendizaje de direcciones MAC en VPLS tradicional y en BGP EVPN?**
  VPLS tradicional aprende las direcciones MAC en el *plano de datos* mediante inundación (*flood-and-learn*) sobre pseudowires en malla completa, mientras que EVPN distribuye las direcciones MAC e IP en el *plano de control* utilizando rutas BGP Tipo 2 (`MAC/IP Advertisement`), eliminando la inundación desconocida innecesaria en el núcleo.

- **¿Cómo evita VPLS los bucles de Capa 2 en una malla completa de pseudowires entre routers `PE`?**
  Mediante la regla de *Split Horizon*: las tramas recibidas desde un pseudowire del núcleo nunca se reenvían hacia otro pseudowire de la misma instancia VFI, solo hacia los *Attachment Circuits* locales.

- **¿Qué ventaja aporta EVPN frente a VPLS en escenarios *multi-homed* (CE conectado a dos PE activos)?**
  EVPN soporta balanceo de carga *Active-Active* por flujo gracias al *Ethernet Segment Identifier (ESI)* y a las rutas Tipo 1 y Tipo 4 (elección de Designated Forwarder), mientras que VPLS tradicional suele restringir el acceso a *Active-Standby* o depender de STP.
