# Usuarios, grupos, sudo y envejecimiento de claves

## Objetivos
- Delegar privilegios administrativos mediante archivos modulares en `/etc/sudoers.d/` validados sintácticamente.
- Configurar reglas `NOPASSWD` orientadas a grupos de administración (`%grupo`).
- Aplicar políticas de caducidad y advertencia de contraseñas sobre cuentas locales usando `chage`.

## Topología
Equipos en GNS3: **SRV1** (`noble-linux`), **GW1** (`vios-l3`).

**Enlaces:**
- `SRV1` (puerto `0` / `ens3`) ↔ `GW1` (puerto `0` / `Gi0/0`)

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.100.10/24` | `—` |

## Tareas
1. Crea el archivo `/etc/sudoers.d/netadmins` con permisos restrictivos (`0440`) otorgando privilegios `NOPASSWD: ALL` al grupo `%netadmins`, asegurándote de validar la sintaxis con `visudo -cf`.
2. Asegúrate de que el usuario `ana` existe y aplica una política de envejecimiento de contraseña mediante `chage` con un máximo de `90` días entre cambios (`-M 90`) y advertencia de `7` días (`-W 7`).

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático comprobará en `SRV1`:
- **SRV1**: `sudo cat /etc/sudoers.d/netadmins` — espera `netadmins` y `NOPASSWD` *(50 pts)*
- **SRV1**: `sudo chage -l ana` — espera `90` *(50 pts)*

## Preguntas de repaso
- **¿Por qué siempre debe usarse `visudo` o `visudo -cf` al editar archivos en `/etc/sudoers.d/`?** Porque valida la sintaxis antes de aplicar cambios; un error tipográfico en `sudoers` puede bloquear por completo el uso de `sudo` en el sistema.
- **¿Qué permisos debe tener un archivo dentro de `/etc/sudoers.d/` para que `sudo` lo cargue?** Debe pertenecer a `root:root` y tener modo `0440` (`r--r-----`), además de no terminar en `~` ni contener puntos (`.`) en su nombre.
- **¿Qué ocurre si ejecutas `chage -M 90` frente a editar `/etc/login.defs`?** `chage` modifica de forma inmediata los metadatos de envejecimiento de una cuenta ya existente en `/etc/shadow`, mientras que `/etc/login.defs` solo define valores predeterminados para cuentas futuras.
