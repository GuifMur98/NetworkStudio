# Segment Routing (SR-MPLS) con IS-IS y Prefix-SID

## Objetivos

- Desplegar IS-IS Nivel 2 (`level-2-only`) con métricas extendidas (`metric-style wide`) como IGP de núcleo entre `PE1`, `P1`, `P2` y `PE2`.
- Activar Segment Routing MPLS (`segment-routing mpls`) eliminando la dependencia de LDP mediante el bloque global SRGB (`16000`–`23999`).
- Asignar índices *Prefix-SID* únicos a cada `Loopback0` `/32` mediante el mapa de prefijos conectados de Segment Routing para generar etiquetas MPLS deterministas en toda la red.
- Validar las adyacencias IS-IS L2 y el estado global SR-MPLS mediante los comandos `show` del evaluador.

## Topología

La topología mantiene cuatro routers Cisco IOSv (`vios-l3`) interconectados en diamante en un único dominio IS-IS Área `49.0001`:

- **Equipos:** `PE1` (`vios-l3`), `P1` (`vios-l3`), `P2` (`vios-l3`) y `PE2` (`vios-l3`).
- **Enlaces:**
  - `PE1` (`Gi0/0`, puerto `0`) ↔ `P1` (`Gi0/0`, puerto `0`)
  - `PE1` (`Gi0/1`, puerto `1`) ↔ `P2` (`Gi0/0`, puerto `0`)
  - `P1` (`Gi0/1`, puerto `1`) ↔ `PE2` (`Gi0/0`, puerto `0`)
  - `P2` (`Gi0/1`, puerto `1`) ↔ `PE2` (`Gi0/1`, puerto `1`)

## Direccionamiento

| Equipo | Interfaz | Dirección IP / Máscara | NET IS-IS / Prefix-SID |
| :--- | :--- | :--- | :--- |
| `PE1` | `Gi0/0` / `Lo0` | `10.28.1.1/30` / `10.28.0.1/32` | `49.0001.0000.0000.0001.00` / Index `1` (Etiqueta `16001`) |
| `PE1` | `Gi0/1` | `10.28.14.1/30` | Hacia `P2 Gi0/0` (`10.28.14.2/30`) |
| `P1` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.28.1.2/30` / `10.28.2.1/30` / `10.28.0.2/32` | `49.0001.0000.0000.0002.00` / Index `2` (Etiqueta `16002`) |
| `P2` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.28.14.2/30` / `10.28.3.1/30` / `10.28.0.3/32` | `49.0001.0000.0000.0003.00` / Index `3` (Etiqueta `16003`) |
| `PE2` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.28.2.2/30` / `10.28.3.2/30` / `10.28.0.4/32` | `49.0001.0000.0000.0004.00` / Index `4` (Etiqueta `16004`) |
| `PE2` | `Loopback1` (ref.) | `10.28.4.1/30` | Prefijo de referencia de borde en `PE2` |

## Tareas

1. **Configurar direccionamiento IP de núcleo y Loopbacks para Segment Routing (SR-MPLS) con IS-IS y Prefix-SID.**
   - Configura las interfaces físicas `/30` y las `Loopback0` `/32` en `PE1`, `P1`, `P2` y `PE2`.
   - Declara el proceso `router isis CORE` en cada nodo con su dirección `NET` única, restringiendo la operación a `level-2-only` y habilitando `metric-style wide` (obligatorio para transportar TLVs de Segment Routing).
   - Activa IS-IS en `Loopback0` y en las interfaces físicas usando `isis network point-to-point` para evitar elecciones innecesarias de DIS en enlaces P2P.

2. **Implementar la configuración principal de Segment Routing, IS-IS Level-2 y Prefix-SID.**
   - Activa `segment-routing mpls` en modo global definiendo el *Segment Routing Global Block* (`global-block 16000 23999`) y asociando un índice `Prefix-SID` único por cada `Loopback0` (`/32`) bajo `connected-prefix-sid-map`.
   - Habilita `segment-routing mpls` dentro del proceso `router isis CORE` en los cuatro routers para que IS-IS distribuya los Prefix-SIDs y Adjacency-SIDs mediante LSPs.

3. **Validar las tablas de enrutamiento, sesiones y políticas con comandos `show` en el Evaluador.**
   - Verifica que las adyacencias IS-IS en `P1` estén activas en estado `UP` y tipo `L2`.
   - Confirma la activación del plano de control SR-MPLS, el rango SRGB y la programación de etiquetas en la LFIB.

## Verificación

Ejecuta los siguientes comandos en consola antes de evaluar el laboratorio:

- En `P1`: `show isis neighbors` — debe mostrar las adyacencias con `PE1` y `PE2` en estado `UP` y tipo `L2`. *(50 pts)*
- En `P1`: `show segment-routing mpls state` — debe mostrar `SR-MPLS` habilitado junto con el bloque `SRGB` (`16000 - 23999`). *(50 pts)*
- En `PE1` (adicional): `show mpls forwarding-table` y `show isis segment-routing prefix-sid-map` — verifica que el destino `10.28.0.4/32` utilice la etiqueta `16004` (`SRGB base + index 4`).

## Preguntas de repaso

- **¿Por qué Segment Routing requiere `metric-style wide` en IS-IS?**
  Porque los *Sub-TLVs* que transportan el SRGB, los *Prefix-SID* y los *Adjacency-SID* solo existen en los TLVs extendidos de IS-IS (como TLV 22 y TLV 135); las métricas estrechas (*narrow*) carecen de soporte para extensiones de ingeniería y Segment Routing.

- **¿Cómo se calcula la etiqueta MPLS real a partir de un `Prefix-SID`?**
  Sumando el índice global del nodo al valor inicial del *SRGB* local del siguiente salto (`Etiqueta = SRGB_Start + Index`). Con el SRGB estándar `16000–23999`, el índice `4` de `PE2` genera la etiqueta `16004` en todos los nodos que compartan el mismo SRGB.

- **¿Qué ventaja principal ofrece SR-MPLS frente a MPLS con LDP en el núcleo?**
  Elimina un protocolo de señalización adicional (LDP), evita problemas de sincronización IGP-LDP tras fallos de enlace y permite implementar *source routing* y ingeniería de tráfico sin mantener estado por túnel en los routers `P`.
