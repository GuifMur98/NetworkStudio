# Usuarios, grupos y cuentas locales

## Objetivos
- Crear grupos locales en `/etc/group` mediante `groupadd`.
- Provisionar cuentas de usuario con directorio personal, shell interactivo y pertenencia a grupos suplementarios (`useradd`).
- Consultar la base de datos NSS local con `getent` e `id` para validar UID, GID y membresías.

## Topología
Equipos en GNS3: **SRV1** (`noble-linux`), **GW1** (`vios-l3`).

**Enlaces:**
- `SRV1` (puerto `0` / `ens3`) ↔ `GW1` (puerto `0` / `Gi0/0`)

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.100.10/24` | `—` |

## Tareas
1. Crea el grupo local `redes` en `SRV1` utilizando la herramienta administrativa de gestión de grupos.
2. Crea la cuenta de usuario `ana` asegurándote de generar su directorio *home* (`/home/ana`), asignarle el shell `/bin/bash` y añadirla como miembro suplementario del grupo `redes`.
3. Verifica en `/etc/passwd`, `/etc/group` o mediante `getent` e `id` que `ana` figura correctamente dentro del grupo `redes`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras crear el grupo y la cuenta; el evaluador automático comprobará en `SRV1`:
- **SRV1**: `getent group redes` — espera `ana` *(50 pts)*
- **SRV1**: `id ana` — espera `redes` *(50 pts)*

## Preguntas de repaso
- **¿Qué diferencia hay entre `-g` y `-G` en `useradd` / `usermod`?** `-g` define el grupo primario de la cuenta (registrado en `/etc/passwd`), mientras que `-G` asigna grupos suplementarios o secundarios (registrados en `/etc/group`).
- **¿Qué riesgo ocurre si ejecutas `usermod -G nuevo_grupo usuario` sin la opción `-a`?** Se reemplazan todos los grupos suplementarios previos del usuario por el nuevo listado; por ello debe usarse siempre `usermod -aG` al agregar membresías.
- **¿Por qué se prefiere `getent passwd` o `getent group` frente a `cat /etc/passwd`?** Porque `getent` consulta NSS (*Name Service Switch*), incluyendo tanto fuentes locales como directorios centralizados (LDAP/SSSD) si están configurados.
