# Servidores Linux: Usuarios, grupos y privilegios sudo

## Objetivos

- Crear grupos funcionales de seguridad (`netops`) para segmentar la administración operativa en Linux.
- Aprovisionar usuarios operadores (`operador1`) asignados al grupo `netops` con directorio personal y shell interactivo.
- Crear cuentas de servicio no interactivas (`svc_backup`) con el shell restringido `/usr/sbin/nologin` para evitar inicios de sesión remotos o locales.
- Configurar privilegios `sudo` granulares en `/etc/sudoers.d/netops` validando su sintaxis con `visudo -cf`.

## Topología

Un servidor Linux (`SRV1`) conectado a un router de acceso (`R1`):

- **Equipos**: `SRV1` (`noble-linux`) y `R1` (`vios-l3`).
- **Enlaces**:
  - `SRV1` (`ens3`, puerto `0`) ↔ `R1` (`Gi0/0`, puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.60.10/24` | `192.168.60.1` |
| `R1` *(gateway)* | `Gi0/0` | `192.168.60.1/24` | `—` |

## Tareas

1. En `SRV1`, crea el grupo `netops` y añade un nuevo usuario `operador1` con directorio home y pertenencia suplementaria al grupo `netops`, asignando además permisos `sudo` acotados en `/etc/sudoers.d/netops`.
2. Crea la cuenta de sistema `svc_backup` con el shell `/usr/sbin/nologin` para impedir cualquier acceso de terminal interactiva.

## Verificación

Ejecuta los siguientes comandos en `SRV1` para comprobar la correcta creación de grupo, usuario y shell restringido:

- En `SRV1`: `getent group netops` (debe contener a `operador1`).
- En `SRV1`: `getent passwd svc_backup` (debe mostrar `/usr/sbin/nologin`).

## Preguntas de repaso

1. **¿Por qué las cuentas de servicio como `svc_backup` deben configurarse con `/usr/sbin/nologin` o `/bin/false`?**
   Porque dichas cuentas existen solo para ejecutar procesos o tareas programadas; bloquearles el shell interactivo evita que un atacante use esas credenciales o llaves comprometidas para abrir una consola SSH o local.
2. **¿Por qué se recomienda colocar reglas personalizadas en `/etc/sudoers.d/` en vez de editar directamente `/etc/sudoers`?**
   Facilita la gestión modular por equipo o rol, evita conflictos durante actualizaciones del paquete `sudo` y permite validar archivos aislados con `visudo -cf`.
3. **¿Qué peligro conlleva editar un archivo `sudoers` con un editor común sin validarlo mediante `visudo`?**
   Un solo error de sintaxis deja inoperativo el comando `sudo` en todo el servidor, pudiendo bloquear la administración si el acceso directo como `root` está deshabilitado.
4. **¿Qué diferencia hay entre `useradd -g` y `useradd -G`?**
   `-g` establece el grupo primario del usuario, mientras que `-G` añade grupos suplementarios (como `netops` o `sudo`) manteniendo un grupo primario propio.
