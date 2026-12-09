# Núcleo MPLS con LDP y Loopbacks /32 en OSPF

## Objetivos

- Configurar conectividad IP punto a punto y direcciones `Loopback0` `/32` entre los routers `PE1`, `P1`, `P2` y `PE2` utilizando OSPF área 0 como IGP de núcleo.
- Desplegar MPLS y Label Distribution Protocol (LDP) en todas las interfaces de tránsito del backbone, fijando el LDP Router-ID en `Loopback0`.
- Analizar la formación de adyacencias LDP, la distribución de etiquetas en la LIB y la programación de la tabla LFIB para el reenvío conmutado por etiquetas.
- Validar el plano de control y de datos MPLS mediante los comandos `show` exigidos por el evaluador.

## Topología

La topología de este laboratorio emula un núcleo de proveedor de servicios (SP Core) en diamante con cuatro routers Cisco IOSv (`vios-l3`):

- **Equipos:** `PE1` (`vios-l3`), `P1` (`vios-l3`), `P2` (`vios-l3`) y `PE2` (`vios-l3`).
- **Enlaces:**
  - `PE1` (`Gi0/0`, puerto `0`) ↔ `P1` (`Gi0/0`, puerto `0`)
  - `PE1` (`Gi0/1`, puerto `1`) ↔ `P2` (`Gi0/0`, puerto `0`)
  - `P1` (`Gi0/1`, puerto `1`) ↔ `PE2` (`Gi0/0`, puerto `0`)
  - `P2` (`Gi0/1`, puerto `1`) ↔ `PE2` (`Gi0/1`, puerto `1`)

## Direccionamiento

| Equipo | Interfaz | Dirección IP / Máscara | Enlace / Rol |
| :--- | :--- | :--- | :--- |
| `PE1` | `Gi0/0` / `Lo0` | `10.24.1.1/30` / `10.24.0.1/32` | Hacia `P1 Gi0/0` (`10.24.1.2/30`) / LDP RID |
| `PE1` | `Gi0/1` | `10.24.14.1/30` | Hacia `P2 Gi0/0` (`10.24.14.2/30`) |
| `P1` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.24.1.2/30` / `10.24.2.1/30` / `10.24.0.2/32` | `PE1` ↔ `P1` ↔ `PE2` / LDP RID |
| `P2` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.24.14.2/30` / `10.24.3.1/30` / `10.24.0.3/32` | `PE1` ↔ `P2` ↔ `PE2` / LDP RID |
| `PE2` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.24.2.2/30` / `10.24.3.2/30` / `10.24.0.4/32` | Hacia `P1` y `P2` / LDP RID |
| `PE2` | `Loopback1` (ref.) | `10.24.4.1/30` | Prefijo de referencia de borde en `PE2` |

## Tareas

1. **Configurar direccionamiento IP de núcleo y Loopbacks para Núcleo MPLS con LDP y Loopbacks /32 en OSPF.**
   - Asigna las direcciones `/30` en las interfaces `Gi0/0` y `Gi0/1` de cada router y crea `Loopback0` con máscara `/32`.
   - Configura OSPF proceso `1` en área `0` anunciando las subredes de enlace y las `Loopback0` como rutas `/32` (verifica que el tipo de red en `Loopback0` sea `LOOPBACK` para conservar la máscara `/32` exacta requerida por LDP).
   - Verifica antes de activar MPLS que exista alcanzabilidad IP completa entre todas las `Loopback0`.

2. **Implementar la configuración principal de MPLS LDP, LFIB y LSR Core.**
   - Habilita Cisco Express Forwarding (`ip cef`) y el reenvío MPLS global (`mpls ip`) junto con el protocolo de etiquetas LDP en los cuatro routers.
   - Fuerza el identificador de router LDP hacia `Loopback0` para garantizar estabilidad de sesión TCP (puerto 646) independientemente del estado de las interfaces físicas.
   - Activa MPLS en cada interfaz física de tránsito (`Gi0/0` y `Gi0/1`) en `PE1`, `P1`, `P2` y `PE2`.

3. **Validar las tablas de enrutamiento, sesiones y políticas con comandos `show` en el Evaluador.**
   - Comprueba que las sesiones LDP alcancen el estado `Oper` entre vecinos adyacentes.
   - Revisa la LFIB para confirmar las operaciones `Pop Label` (PHP en el penúltimo salto) y el intercambio de etiquetas hacia las `Loopback0` remotas.
   - Ejecuta **Evaluar Laboratorio** cuando todas las adyacencias y etiquetas estén activas.

## Verificación

Ejecuta los siguientes comandos de verificación en consola antes de lanzar el evaluador automático:

- En `P1`: `show mpls ldp neighbor` — debe mostrar sesiones activas con `Peer LDP Ident` para `10.24.0.1:0` (`PE1`) y `10.24.0.4:0` (`PE2`) en estado `Oper`. *(50 pts)*
- En `P1`: `show mpls forwarding-table` — debe mostrar las columnas `Local` y `Outgoing` con etiquetas asignadas para las `Loopback0` `/32` y subredes del núcleo. *(50 pts)*
- En `PE1` (adicional): `traceroute mpls ipv4 10.24.0.4/32` o `show mpls ldp bindings` — verifica la ruta etiquetada de extremo a extremo.

## Preguntas de repaso

- **¿Por qué es indispensable que las Loopbacks anunciadas en OSPF mantengan máscara `/32` al usar LDP?**
  Porque LDP asigna y vincula etiquetas por coincidencia exacta de prefijo FEC; si OSPF anuncia una Loopback como `/24` o con máscara distinta a la que LDP espera, la cadena de conmutación por etiquetas se rompe y los paquetes caen a enrutamiento IP sin etiqueta.

- **¿Qué ventaja aporta fijar `mpls ldp router-id Loopback0 force`?**
  Asegura que la dirección de transporte TCP (puerto 646) y el LDP Identifier usen la interfaz lógica siempre activa `Loopback0`, evitando reinicios de sesión si una interfaz física cae y permitiendo aprovechar rutas redundantes por `P1` o `P2`.

- **¿Qué significa `Pop tag` o `Pop Label` en `show mpls forwarding-table` en `P1` hacia la Loopback de `PE2`?**
  Corresponde al mecanismo Penultimate Hop Popping (PHP): `P1` retira la etiqueta externa antes de entregar el paquete a `PE2`, evitando que `PE2` realice una doble búsqueda (LFIB + FIB) en el salto final.
