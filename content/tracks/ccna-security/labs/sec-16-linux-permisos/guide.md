# Servidores Linux: Permisos de archivos y ACLs

## Objetivos

- Aplicar el principio de mínimo privilegio (*Least Privilege*) sobre directorios y archivos confidenciales en Ubuntu Linux (`SRV1`).
- Crear la bóveda `/opt/sec_vault` y el archivo sensible `/opt/sec_vault/llaves.conf` con propiedad y grupo controlados.
- Configurar permisos octales restrictivos (`750` para el directorio y `600` para el archivo de claves) eliminando todo acceso a `others`.
- Validar los permisos resultantes mediante `stat` y revisar el uso complementario de ACLs POSIX (`setfacl`/`getfacl`).

## Topología

Un servidor Ubuntu Linux (`SRV1`) se conecta directamente a un router de acceso (`R1`):

- **Equipos**: `SRV1` (`noble-linux`) y `R1` (`vios-l3`).
- **Enlaces**:
  - `SRV1` (`ens3`, puerto `0`) ↔ `R1` (`Gi0/0`, puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.60.10/24` | `192.168.60.1` |
| `R1` *(gateway)* | `Gi0/0` | `192.168.60.1/24` | `—` |

## Tareas

1. Configura la conectividad base de red entre `SRV1` y `R1`, y crea el directorio `/opt/sec_vault` junto con el archivo confidencial `/opt/sec_vault/llaves.conf`.
2. Asigna el propietario adecuado (`root:root` o el usuario administrador designado) y aplica permisos `600` al archivo `/opt/sec_vault/llaves.conf` para que solo el propietario pueda leer y escribir.
3. Establece permisos `750` sobre el directorio `/opt/sec_vault` para bloquear cualquier lectura o ejecución por parte de `others`, y verifica opcionalmente permisos granulares con `getfacl`.

## Verificación

Ejecuta los siguientes comandos en `SRV1` para confirmar los permisos octales exactos:

- En `SRV1`: `stat -c '%a' /opt/sec_vault/llaves.conf` (debe devolver `600`).
- En `SRV1`: `stat -c '%a' /opt/sec_vault` (debe devolver `750`).

## Preguntas de repaso

1. **¿Qué representa exactamente cada dígito en el permiso octal `750` aplicado a un directorio?**
   El propietario (`user`) tiene lectura, escritura y ejecución/travesía (`7` = `rwx`); el grupo (`group`) tiene lectura y travesía (`5` = `r-x`); y el resto de usuarios (`others`) no tiene ningún permiso (`0` = `---`).
2. **¿Por qué un archivo con claves privadas o secretos debe tener permiso `600` y nunca `644` o `777`?**
   Porque con `644` cualquier usuario local del sistema puede leer el archivo de secretos, y con `777` cualquiera puede leerlo y modificarlo; `600` (`rw-------`) restringe lectura y escritura exclusivamente al propietario.
3. **¿Qué diferencia existe entre el permiso de ejecución (`x`) en un archivo regular y en un directorio?**
   En un archivo regular permite ejecutarlo como programa o script; en un directorio permite atravesarlo (`cd`) y acceder a los metadatos de sus inodos internos.
4. **¿Cuándo conviene utilizar ACLs POSIX (`setfacl`) en lugar de depender solo de `chmod`?**
   Cuando necesitas conceder acceso específico de lectura o escritura a un usuario o grupo adicional sin cambiar el grupo propietario principal ni abrir permisos a `others`.
