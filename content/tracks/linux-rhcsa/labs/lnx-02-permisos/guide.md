# Permisos de archivos y umask

## Objetivos
- Aplicar permisos estándar mediante notación octal y simbólica con `chmod`.
- Comprender la diferencia de privilegios entre un script ejecutable compartido por grupo (`750`) y un archivo criptográfico privado (`600`).
- Modificar propietarios y grupos de archivos con `chown` y consultar la máscara de creación por defecto (`umask`).
- Verificar los modos octales resultantes empleando `stat` y `ls -l`.

## Topología
Equipos en GNS3: **SRV1** (`noble-linux`), **GW1** (`vios-l3`).

**Enlaces:**
- `SRV1` (puerto `0` / `ens3`) ↔ `GW1` (puerto `0` / `Gi0/0`)

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.100.10/24` | `—` |

## Tareas
1. Crea el archivo `/opt/perm_test.sh` (puedes incluir un encabezado `#!/bin/bash`) y asigna permisos octales `750` (`rwxr-x---`) para que el propietario tenga control total, el grupo pueda leer/ejecutar y el resto de usuarios no tenga acceso.
2. Crea el archivo `/opt/secreto.key` y restringe sus permisos a `600` (`rw-------`) para que únicamente su propietario pueda leerlo y modificarlo.
3. Consulta el valor actual de `umask` en tu sesión de shell y calcula cómo afecta a los permisos iniciales de nuevos archivos y directorios.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar los permisos; el evaluador automático comprobará en `SRV1`:
- **SRV1**: `stat -c '%a' /opt/perm_test.sh` — espera `750` *(50 pts)*
- **SRV1**: `stat -c '%a' /opt/secreto.key` — espera `600` *(50 pts)*

Para validar adicionalmente propietario, grupo y representación simbólica:
```bash
ls -l /opt/perm_test.sh /opt/secreto.key
umask
```

## Preguntas de repaso
- **¿Qué significa el valor `750` en términos de propietario, grupo y otros?** El propietario posee lectura, escritura y ejecución (`4+2+1=7`), el grupo lectura y ejecución (`4+1=5`), y otros ningún permiso (`0`).
- **Si `umask` es `0022`, ¿con qué permisos nace un archivo regular recién creado?** Nace con `644` (`rw-r--r--`), ya que la máscara base de archivos es `666` (sin bit de ejecución por defecto) menos `022`.
- **¿Por qué herramientas como `ssh` rechazan claves privadas con permisos `644`?** Porque permiten lectura a otros usuarios del sistema local; las claves privadas deben permanecer en `600` (`rw-------`) o `400`.
