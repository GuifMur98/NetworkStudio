# Firewall por zonas (Zone-Based Firewall)

## Objetivos

- Segmentar las interfaces de `R1` en dos zonas de seguridad independientes: `INSIDE` (`Gi0/1`) y `OUTSIDE` (`Gi0/0`).
- Clasificar el tráfico permitido (`ICMP`, `HTTP`, `TCP`) mediante un `class-map type inspect match-any CM-INSPECT`.
- Definir un `policy-map type inspect PM-IN-OUT` con inspección con estado (*stateful*) para el tráfico autorizado y bloqueo por defecto.
- Vincular la política al par de zonas unidireccional `IN-TO-OUT` (`INSIDE` → `OUTSIDE`) y validar las tablas de zonas y sesiones.

## Topología

`R1` actúa como firewall perimetral por zonas entre la red interna de `PC1` y la red externa conectada a través de `R2`:

- **Equipos**: `R1` (`vios-l3`), `R2` (`vios-l3`), `PC1` (`vpcs`) y `PC2` (`vpcs`).
- **Enlaces**:
  - `R1` (`Gi0/0`, puerto `0`) ↔ `R2` (`Gi0/0`, puerto `0`)
  - `R1` (`Gi0/1`, puerto `1`) ↔ `PC1` (`Ethernet0`, puerto `0`)
  - `R2` (`Gi0/1`, puerto `1`) ↔ `PC2` (`Ethernet0`, puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `R1` | `Gi0/1 (INSIDE)` | `192.168.10.1/24` | `—` |
| `R1` | `Gi0/0 (OUTSIDE)` | `203.0.113.1/30` | `—` |
| `R2` | `Gi0/0` | `203.0.113.2/30` | `—` |
| `R2` | `Gi0/1` | `198.51.100.1/24` | `—` |
| `PC1` / `PC2` | `Ethernet0` | `192.168.10.10/24` / `198.51.100.10/24` | `192.168.10.1` / `198.51.100.1` |

## Tareas

1. Crea las zonas de seguridad `INSIDE` y `OUTSIDE` en `R1` y configura el direccionamiento y enrutamiento básico entre `R1` y `R2`.
2. Define el mapa de clases `class-map type inspect match-any CM-INSPECT` coincidiendo con los protocolos `icmp`, `http` y `tcp`.
3. Crea el mapa de políticas `policy-map type inspect PM-IN-OUT` aplicando la acción `inspect` sobre `CM-INSPECT` (y `drop` en `class class-default`), y asócialo a un `zone-pair security IN-TO-OUT` desde `INSIDE` hacia `OUTSIDE`.
4. Asigna `zone-member security INSIDE` a `Gi0/1` y `zone-member security OUTSIDE` a `Gi0/0`.

## Verificación

Ejecuta los siguientes comandos en `R1` para comprobar la creación de zonas y el vínculo del *zone-pair*:

- En `R1`: `show zone security` (debe listar las zonas `INSIDE` y `OUTSIDE` con sus respectivas interfaces).
- En `R1`: `show zone-pair security` (debe mostrar `IN-TO-OUT` con la política de servicio `PM-IN-OUT`).

## Preguntas de repaso

1. **¿Qué sucede por defecto cuando asignas dos interfaces a zonas distintas sin crear un `zone-pair` entre ellas?**
   Todo el tráfico entre ambas zonas queda bloqueado implícitamente por la regla de aislamiento de ZPF (excepto el tráfico dirigido a la zona `self`, es decir, al propio router).
2. **¿Cuál es la diferencia entre las acciones `pass` e `inspect` dentro de un `policy-map type inspect`?**
   `inspect` realiza seguimiento con estado (*stateful*) creando una entrada temporal para permitir automáticamente el tráfico de retorno; `pass` deja pasar el paquete en una sola dirección sin abrir estado de retorno.
3. **¿Qué ocurre si intentas que una interfaz en la zona `INSIDE` envíe tráfico hacia una interfaz que no pertenece a ninguna zona?**
   El router descarta el tráfico: en ZPF no se permite el tránsito entre una interfaz con zona asignada y una interfaz sin zona.
4. **¿Por qué se utiliza `match-any` en lugar de `match-all` en `CM-INSPECT`?**
   Porque un paquete nunca puede ser `icmp`, `http` y `tcp` al mismo tiempo en la misma sesión; `match-any` evalúa una condición lógica `OR` para inspeccionar cualquiera de esos protocolos.
