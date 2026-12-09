# IS-IS Multiárea, Wide Metrics, DIS Tuning y Route Leaking L2→L1

## Objetivos

- Construir un dominio **IS-IS Multiárea** diferenciando nodos **Level 1** (`49.0001`), frontera **Level 1-2** y Backbone **Level 2-only** (`49.0002`).
- Habilitar **`metric-style wide`** (TLVs extendidos RFC 5305) y optimizar adyacencias troncales mediante **`isis network point-to-point`**.
- Controlar la elección del **DIS (*Designated Intermediate System*)** mediante prioridad en el enlace multiacceso Ethernet `R1–R2`.
- Implementar **Route Leaking (`L2 -> L1`)** filtrado con `ip prefix-list` y `route-map` para inyectar `10.52.4.4/32` hacia el área L1 de `R1`.

## Topología

Equipos en GNS3: **R1** (`vios-l3`), **R2** (`vios-l3`), **R3** (`vios-l3`), **R4** (`vios-l3`).

**Enlaces:**
- `R1` (`Gi0/0`, puerto `0`) ↔ `R2` (`Gi0/0`, puerto `0`) — Segmento Área `49.0001` (Broadcast L1, elección DIS)
- `R2` (`Gi0/1`, puerto `1`) ↔ `R3` (`Gi0/0`, puerto `0`) — Enlace troncal interárea (`point-to-point` L2)
- `R3` (`Gi0/1`, puerto `1`) ↔ `R4` (`Gi0/0`, puerto `0`) — Enlace Backbone Área `49.0002` (`point-to-point` L2)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | NET IS-IS / Rol |
| :--- | :--- | :--- | :--- |
| `R1` | `Loopback0` | `10.52.1.1/32` | `49.0001.0105.2000.0001.00` (`level-1`) |
| `R1` | `Gi0/0` | `10.52.12.1/30` | Área `49.0001` (Broadcast L1) |
| `R2` | `Loopback0` | `10.52.2.2/32` | `49.0001.0105.2000.0002.00` (`level-1-2`) |
| `R2` | `Gi0/0` | `10.52.12.2/30` | Área `49.0001` (DIS `priority 100`) |
| `R2` | `Gi0/1` | `10.52.23.1/30` | Enlace `point-to-point` L2 |
| `R3` | `Loopback0` | `10.52.3.3/32` | `49.0002.0105.2000.0003.00` (`level-2-only`) |
| `R3` | `Gi0/0` | `10.52.23.2/30` | Enlace `point-to-point` L2 |
| `R3` | `Gi0/1` | `10.52.34.1/30` | Enlace `point-to-point` L2 |
| `R4` | `Loopback0` | `10.52.4.4/32` | `49.0002.0105.2000.0004.00` (`level-2-only`) |
| `R4` | `Gi0/0` | `10.52.34.2/30` | Enlace `point-to-point` L2 |

## Tareas

1. Configurar las interfaces físicas y `Loopback0` en los cuatro routers y habilitar el proceso `router isis CORE` con su dirección `net` única y rol correspondiente (`level-1` en `R1`, `level-1-2` en `R2`, `level-2-only` en `R3` y `R4`), incluyendo `passive-interface Loopback0`.
2. Configurar `metric-style wide` dentro de `router isis CORE` en todos los routers y aplicar `isis network point-to-point` en los enlaces `R2–R3` y `R3–R4`.
3. En el segmento broadcast `R1–R2` (`Gi0/0`), mantener el tipo de red LAN por defecto, restringir la interfaz a `isis circuit-type level-1` y configurar en `R2` la prioridad `isis priority 100 level-1` para garantizar que `R2` gane la elección de DIS.
4. En `R2`, definir una `ip prefix-list` que empareje `10.52.4.4/32`, vincularla a un `route-map` y aplicar `redistribute isis ip level-2 into level-1 route-map <NOMBRE>` para inyectar selectivamente el prefijo de `R4` en el área L1.

## Verificación

Valida el plano de control y la tabla de enrutamiento con los siguientes comandos:

- En `R2`: `show isis neighbors` (espera adyacencia `L1` hacia `R1` y `L2` hacia `R3` en estado `UP`, con `Circuit Id` indicando el DIS en `Gi0/0` y `00` en el P2P `Gi0/1`)
- En `R1`: `show ip route isis` (espera ver la ruta por defecto `i*L1 0.0.0.0/0` generada por el bit `ATT` de `R2` y además el prefijo filtrado `i ia 10.52.4.4/32`)
- En `R2`: `show clns protocol` (espera ver `49.0001`, `IS-Type: level-1-2` y `Generate wide metrics` / `Accept wide metrics`)
- En `R1`: `show clns interface GigabitEthernet0/0` para comprobar quién fue elegido DIS en el segmento LAN `R1–R2`.

## Preguntas de repaso

1. **¿Por qué `R1` muestra `10.52.4.4/32` con el código `i ia` tras el Route Leaking cuando normalmente solo tendría `i*L1 0.0.0.0/0`?**  
   Por defecto un router L1 únicamente recibe la ruta por defecto hacia el L1/L2 más cercano que anuncia el bit `ATT`. Al filtrar prefijos L2 hacia L1 en `R2`, esos prefijos se marcan con el bit *Up/Down* y aparecen en `R1` como rutas inter-área (`i ia`), evitando además que otro L1/L2 los devuelva hacia L2.
2. **¿Qué ventaja tiene configurar `isis network point-to-point` en enlaces entre exactamente dos routers (`R2–R3` y `R3–R4`)?**  
   Evita la elección de DIS y la generación de un Pseudonode LSP, reduce el tamaño de la LSDB y acelera la convergencia inicial porque no requiere temporizadores de sincronización LAN ni CSNPs cada 10 segundos.
3. **¿Qué diferencia existe entre ajustar la prioridad DIS en IS-IS (`isis priority 100 level-1`) frente a la prioridad DR en OSPF?**  
   En IS-IS la elección de DIS es *preemptive* (si `R2` sube después o se incrementa su prioridad a `100`, asume el rol de DIS inmediatamente) y no existe un Backup DIS de respaldo.
