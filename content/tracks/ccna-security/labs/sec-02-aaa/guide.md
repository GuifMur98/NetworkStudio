# AAA: autenticación local, TACACS+ y RADIUS

## Objetivos

- Habilitar el modelo `aaa new-model` en Cisco IOS creando una cuenta local de emergencia (`rescueadmin`) para evitar bloqueos administrativos.
- Declarar servidores externos TACACS+ (`10.0.0.10`) y RADIUS (`10.0.0.11`) con sus respectivas claves compartidas y direccionamiento de enlace.
- Configurar listas nombradas y por defecto para autenticación de inicio de sesión VTY (`VTY_AUTH`), autorización EXEC (`default`) y contabilidad (`accounting`).
- Validar las directivas AAA activas y la definición del servidor TACACS+ mediante comandos `show running-config`.

## Topología

La topología conecta el router bajo administración con un segundo router que representa el segmento de servidores de autenticación:

- **Equipos**: `R1` (`vios-l3`) y `R2` (`vios-l3`).
- **Enlaces**:
  - `R1` (`Gi0/0`, puerto `0`) ↔ `R2` (`Gi0/0`, puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `R1` | `Gi0/0` | `10.0.0.1/24` | `—` |
| `R2` | `Gi0/0 (Server Sim)` | `10.0.0.10/24` | `—` |

## Tareas

1. Configura las interfaces `Gi0/0` de `R1` y `R2` en la subred `10.0.0.0/24`, activa `aaa new-model` en `R1` y crea el usuario local de respaldo `rescueadmin` con privilegio 15.
2. Declara en `R1` el servidor TACACS+ apuntando a `10.0.0.10` y el servidor RADIUS apuntando a `10.0.0.11` con claves compartidas seguras.
3. Define la lista de métodos `aaa authentication login VTY_AUTH group tacacs+ local` (y la lista `default` si deseas cubrir consola) y aplícala a `line vty 0 4`.
4. Configura `aaa authorization exec default group tacacs+ local` y habilita `aaa accounting exec default start-stop group tacacs+` para auditar las sesiones administrativas.

## Verificación

Ejecuta los siguientes comandos en `R1` para validar la configuración AAA:

- En `R1`: `show running-config | include aaa` (debe incluir `aaa new-model`, `aaa authentication login` y el respaldo `local`).
- En `R1`: `show running-config | include tacacs` (debe mostrar la dirección `10.0.0.10` del servidor TACACS+).

## Preguntas de repaso

1. **¿Por qué se incluye siempre el método `local` al final de `group tacacs+ local`?**
   Porque actúa como mecanismo de respaldo (*fallback*): Cisco IOS solo consulta la base de datos local si el servidor TACACS+ no responde o es inalcanzable, evitando que el administrador quede bloqueado fuera del router.
2. **¿Qué diferencia clave existe entre TACACS+ y RADIUS respecto al cifrado del paquete?**
   TACACS+ (TCP/49) cifra el cuerpo completo del paquete (cabecera excluida), protegiendo usuario, contraseña y comandos; RADIUS (UDP/1812-1813) solo cifra el atributo de contraseña, dejando el resto en texto claro.
3. **¿Para qué sirve `aaa accounting exec default start-stop group tacacs+`?**
   Registra eventos de inicio (`start`) y cierre (`stop`) de cada sesión EXEC en el servidor AAA, permitiendo auditar quién accedió, desde dónde y durante cuánto tiempo.
4. **¿Qué diferencia hay entre autenticación, autorización y contabilidad en AAA?**
   La autenticación verifica la identidad del usuario, la autorización determina qué nivel de privilegios o comandos puede ejecutar, y la contabilidad registra sus acciones para auditoría.
