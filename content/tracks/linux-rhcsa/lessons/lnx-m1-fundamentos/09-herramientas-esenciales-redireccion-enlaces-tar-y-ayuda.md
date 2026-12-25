---
title: "Herramientas Esenciales EX200: Redirección I/O, Enlaces, Archivos tar/xz, find y Documentación"
order: 9
duration: 45
objectives:
  - "Dominar la redirección de flujos estándar (`stdin`, `stdout`, `stderr`), pipes y `tee` para filtrar y registrar salidas de administración."
  - "Diferenciar enlaces duros (hard links) frente a enlaces simbólicos (soft links) en relación con los inodos y sistemas de archivos."
  - "Empaquetar, comprimir y transferir archivos con `tar` (`gzip`, `bzip2`, `xz`), localizar ficheros con `find` y consultar documentación offline (`man`, `info`, `/usr/share/doc`)."
examTopics: ["EX200-1.1", "EX200-1.2", "EX200-1.3", "EX200-1.4", "EX200-1.5"]
lab: "lnx-01-archivos"
quiz:
  - q: "¿Cuál es la diferencia fundamental respecto al inodo cuando creas un enlace duro (`ln origen destino`) frente a un enlace simbólico (`ln -s origen destino`)?"
    options:
      - "El enlace duro apunta directamente al mismo número de inodo que el archivo original (solo en el mismo sistema de archivos), mientras el enlace simbólico tiene su propio inodo y apunta a la ruta del destino."
      - "El enlace simbólico consume el doble de bloques de datos copiando el contenido entero."
      - "El enlace duro funciona sobre directorios entre particiones XFS y VFAT."
      - "Si borras el archivo original, el enlace duro queda roto inmediatamente."
    answer: 0
    explain: "Un hard link comparte exactamente el mismo inodo y bloques de datos; si se borra el nombre original, el dato sigue accesible mientras el contador de enlaces sea >= 1."
  - q: "¿Qué comando redirige tanto la salida estándar (`stdout`) como los errores (`stderr`) de un script hacia `/var/log/audit.log` sobreescribiendo su contenido?"
    options:
      - "`./audit.sh > /var/log/audit.log 2>&1` (o `&> /var/log/audit.log`)"
      - "`./audit.sh 2> /var/log/audit.log`"
      - "`./audit.sh < /var/log/audit.log`"
      - "`./audit.sh | /var/log/audit.log`"
    answer: 0
    explain: "`>` redirige descriptor 1 (stdout) al archivo y `2>&1` envía descriptor 2 (stderr) al mismo destino que stdout (equivalente a `&>` en Bash)."
  - q: "¿Qué combinación de opciones en `tar` crea un archivo empaquetado comprimido con **xz** llamado `/root/etc_backup.tar.xz` preservando permisos?"
    options:
      - "`tar -cJf /root/etc_backup.tar.xz /etc`"
      - "`tar -czf /root/etc_backup.tar.xz /etc`"
      - "`tar -xvf /root/etc_backup.tar.xz /etc`"
      - "`tar -cjf /root/etc_backup.tar.xz /etc`"
    answer: 0
    explain: "`-c` crea, `-J` comprime con xz (`-z` es gzip y `-j` es bzip2), `-f` especifica el nombre de archivo de salida."
  - q: "En el examen RHCSA EX200 sin acceso a Internet, ¿qué comando busca páginas de manual por palabra clave cuando no recuerdas el nombre exacto de la herramienta?"
    options:
      - "`man -k <palabra>` (o `apropos <palabra>`)"
      - "`man -1 <palabra>`"
      - "`find /etc -name <palabra>`"
      - "`tar -tvf <palabra>`"
    answer: 0
    explain: "`man -k` / `apropos` consulta la base de datos mandb (actualizable con `mandb`) devolviendo todas las páginas `man` relacionadas y su sección."
---
## Para qué sirve este tema

Antes de configurar LVM, SELinux o servicios de red en el examen **Red Hat RHCSA (`EX200`)**, más del 70% de las tareas cotidianas dependen de dominar con fluidez las herramientas esenciales de **Bash** y utilidades GNU: redirección de entrada/salida, búsqueda exacta con `find`, manipulación de enlaces e inodos, archivado comprimido con `tar`, transferencia segura con `scp`/`sftp` y consulta rápida de documentación local (`man`, `info`, `/usr/share/doc`). Un pequeño error de redirección o de ruta relativa en un enlace simbólico puede provocar la pérdida de puntos completos en un examen práctico automatizado.

## Redirección de Flujos Estándar (`stdin`, `stdout`, `stderr`) y Pipes

Todo proceso Linux abre por defecto tres descriptores de archivo:
- **`0` (`stdin`):** Entrada estándar (teclado o archivo con `<`).
- **`1` (`stdout`):** Salida estándar normal (`>` sobreescribe, `>>` añade al final).
- **`2` (`stderr`):** Salida de errores (`2>` sobreescribe, `2>>` añade, `2>/dev/null` descarta errores de permisos).

| Operador Bash | Acción exacta | Caso de uso habitual |
| :--- | :--- | :--- |
| `cmd > file` | Redirige `stdout` sobreescribiendo `file` | Guardar un listado limpio o generar configuración |
| `cmd >> file` | Añade `stdout` al final de `file` | Registrar eventos incrementales en logs |
| `cmd 2> err.log` | Redirige únicamente `stderr` a `err.log` | Aislar mensajes de error para depuración |
| `cmd &> all.log` | Redirige `stdout` y `stderr` juntos (igual que `> all.log 2>&1`) | Capturar salida completa de un script de respaldo |
| `cmd1 \| tee out.txt \| cmd2` | Muestra/guarda en `out.txt` y simultáneamente envía a `cmd2` | Auditar resultados mientras se filtran por tubería |

```bash
# Buscar archivos SUID descartando errores de permiso y guardando copia con tee
find /usr -perm -4000 2>/dev/null | tee /tmp/suid_binaries.txt | wc -l

# Combinar stdout y stderr en un archivo de diagnóstico
systemctl status sshd &> /tmp/sshd_status.txt
```

## Inodos, Enlaces Duros (`Hard Links`) y Enlaces Simbólicos (`Soft Links`)

Cada archivo en un sistema Linux se identifica internamente mediante un **inodo** (estructura que almacena propietario, permisos, marcas de tiempo, tamaño y punteros a los bloques de datos; el nombre del archivo vive únicamente en la entrada del directorio):

- **Enlace duro (`ln archivo enlace`):** Crea un nuevo nombre apuntando al **mismo número de inodo**. Comparte exactamente los mismos datos y permisos; si borras `archivo`, `enlace` sigue intacto porque el contador de enlaces (`Link Count`) baja de 2 a 1. **Restricciones:** no puede cruzar entre distintos sistemas de archivos ni apuntar a directorios.
- **Enlace simbólico (`ln -s /ruta/absoluta/archivo enlace`):** Es un archivo especial pequeño con su **propio inodo** que almacena la ruta hacia el destino. Puede apuntar a directorios y cruzar sistemas de archivos distintos (ej. de `/` a `/mnt/datos`), pero queda roto (*dangling link*) si se elimina o mueve el destino original.

```bash
# Comprobar inodos y enlaces con ls -li
echo "RHCSA EX200" > /tmp/original.txt
ln /tmp/original.txt /tmp/duro.txt
ln -s /tmp/original.txt /tmp/simbolico.txt
ls -li /tmp/original.txt /tmp/duro.txt /tmp/simbolico.txt
```

## Empaquetado, Compresión (`tar`), Búsqueda (`find`) y Transferencia (`scp`/`sftp`)

El examen EX200 evalúa con frecuencia archivar directorios preservando estructura y permisos, y localizar ficheros por propietario, tamaño, permisos o fecha para copiarlos a otro directorio:

- **Opciones clave de `tar`:** `-c` (crear), `-x` (extraer), `-t` (listar contenido), `-v` (verboso), `-f` (archivo destino), `-p` (preservar permisos), `-C <dir>` (extraer en directorio específico).
  - `-z`: compresión **gzip** (`.tar.gz` / `.tgz`, muy rápida).
  - `-j`: compresión **bzip2** (`.tar.bz2`, compresión media).
  - `-J`: compresión **xz** (`.tar.xz`, máxima compresión).
- **Búsqueda avanzada con `find`:** admite criterios combinables (`-name`, `-iname`, `-user`, `-group`, `-size +10M`, `-mtime -7`, `-perm /u=s`, `-type f/d`) y acciones directas con `-exec <cmd> {} \;` o `-exec <cmd> {} +`.
- **Transferencia segura por SSH:** `scp -r /var/log admin@10.10.10.2:/tmp/` para copias puntuales, o `sftp admin@10.10.10.2` para sesiones interactivas (`put`, `get`, `ls`).

```bash
# Crear archivo comprimido con bzip2 y verificar su contenido sin descomprimir
tar -cjpf /root/backup_etc.tar.bz2 /etc/sysconfig /etc/hosts
tar -tjf /root/backup_etc.tar.bz2

# Buscar todos los archivos propiedad del usuario 'student' y copiarlos a /opt/found/
mkdir -p /opt/found
find / -user student -type f -exec cp -a {} /opt/found/ \; 2>/dev/null
```

## Documentación Local Offline (`man`, `info`, `/usr/share/doc`)

En el examen oficial **no existe acceso a Internet**. Cuando necesites recordar parámetros exactos de `chrony.conf`, unidades systemd o `semanage`:
- **Secciones `man`:** `1` comandos de usuario, `5` formatos de archivo de configuración (ej. `man 5 crontab`, `man 5 fstab`), `8` comandos de administración root (ej. `man 8 useradd`).
- **Búsqueda por palabra clave:** `man -k selinux` o `apropos fstab` (si falla, ejecuta `sudo mandb`).
- **Ejemplos completos listos para copiar:** explora `/usr/share/doc/<paquete>/` (por ejemplo ejemplos reales de `rsyslog`, `httpd`, `nfs-utils` o `sudo`).

## Errores comunes

- **Invertir el orden en `2>&1 > archivo`:** en Bash las redirecciones se evalúan de izquierda a derecha; si pones `2>&1` primero, `stderr` va a la pantalla original antes de que `stdout` sea redirigido al archivo. La forma correcta es **`> archivo 2>&1`** o **`&> archivo`**.
- **Crear enlaces simbólicos con rutas relativas desde un directorio distinto:** si creas `ln -s archivo.txt /opt/link.txt` estando en `/root`, el enlace buscará `/opt/archivo.txt` y quedará roto; usa siempre rutas absolutas al crear symlinks.
- **Usar `>` cuando querías añadir al final (`>>`):** un `>` simple trunca a cero bytes un archivo de configuración o registro existente en milisegundos.
- **Olvidar `2>/dev/null` al ejecutar `find /` sin privilegios completos:** llena la salida de líneas `Permission denied`, ocultando los resultados reales o contaminando pipelines.

## Checklist antes de avanzar

- [ ] Redirijo `stdout`, `stderr` y ambos flujos (`&>`, `2>&1`, `| tee`) con precisión.
- [ ] Creo y verifico enlaces duros (`ln`) y simbólicos (`ln -s`) interpretando inodos con `ls -li`.
- [ ] Empaqueto y extraigo archivos con `tar` en `gzip` (`-z`), `bzip2` (`-j`) y `xz` (`-J`), y ejecuto acciones `-exec` con `find`.
- [ ] Localizo ejemplos y sintaxis offline usando `man 5/8`, `man -k` e `/usr/share/doc`.
