# Permisos, bits especiales (SUID/SGID/Sticky) y ACL

## Objetivos
- Configurar directorios colaborativos con el bit especial SGID (`2xxx`) para forzar la herencia del grupo propietario.
- Comprender la función de los bits especiales SUID (`4000`), SGID (`2000`) y Sticky Bit (`1000`).
- Aplicar y auditar listas de control de acceso POSIX (ACL) granulares con `setfacl` y `getfacl`.

## Topología
Equipos en GNS3: **SRV1** (`noble-linux`), **GW1** (`vios-l3`).

**Enlaces:**
- `SRV1` (puerto `0` / `ens3`) ↔ `GW1` (puerto `0` / `Gi0/0`)

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.100.10/24` | `—` |

## Tareas
1. Crea el directorio `/srv/proyecto` y configura sus permisos octales en `2770` para activar el bit SGID junto con acceso total (`rwx`) para propietario y grupo, restringiendo a otros usuarios.
2. Asigna una entrada ACL explícita en `/srv/proyecto` que otorgue permisos `rwx` al usuario `ubuntu` usando `setfacl -m`.
3. Inspecciona los permisos extendidos resultantes con `stat` y `getfacl` (observando el signo `+` en `ls -ld`).

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar los permisos y la ACL; el evaluador automático comprobará en `SRV1`:
- **SRV1**: `stat -c '%a' /srv/proyecto` — espera `2770` *(50 pts)*
- **SRV1**: `getfacl /srv/proyecto` — espera `user:ubuntu:rwx` *(50 pts)*

## Preguntas de repaso
- **¿Qué efecto produce el bit SGID (`2000`) aplicado sobre un directorio?** Todos los archivos y subdirectorios nuevos creados dentro de esa carpeta heredan automáticamente el grupo propietario del directorio padre en lugar del grupo primario del creador.
- **¿Para qué se utiliza el Sticky Bit (`1000`), por ejemplo en `/tmp`?** Impide que un usuario elimine o renombre archivos pertenecientes a otros usuarios dentro de un directorio compartido con escritura pública, aunque tenga permiso de escritura sobre la carpeta.
- **¿Qué sucede con los permisos efectivos de una entrada ACL si la máscara (`mask`) es más restrictiva que dicha entrada?** La entrada `mask::` actúa como límite superior para usuarios nombrados, grupo propietario y grupos nombrados: los permisos efectivos se calculan como la intersección entre la ACL y la máscara.
