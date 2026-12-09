---
title: "Procesamiento Texto (grep/awk/sed), tar/gzip y AutoFS / Samba"
order: 9
duration: 45
objectives:
  - "Filtrar logs y archivos de configuración en una línea con regex extendidas (`grep -E`, `awk`, `sed -i`, `find -exec`)."
  - "Empaquetar y comprimir respaldos preservando permisos/contextos (`tar -czvf`, `tar -cjvf`, `tar -xJvf`)."
  - "Configurar compartición CIFS/Samba (`smbclient`, `mount.cifs`) y montaje automático bajo demanda con **AutoFS**."
examTopics: ["grep-awk-sed", "tar-find", "AutoFS-Samba"]
lab: "lnx-29-pipelines-grep-awk-sed-tar"
quiz:
  - q: "¿Qué combinación de opciones `tar` crea un archivo comprimido con **bzip2** preservando ruta relativa y verbosidad?"
    options:
      - "`tar -cjvf respaldo.tar.bz2 /etc` (`-z` es gzip, `-j` es bzip2, `-J` es xz)"
      - "`tar -xzvf respaldo.tar.bz2`"
      - "`tar -cfz` sin orden válido"
      - "`gzip -t`"
    answer: 0
    explain: "Recordatorio RHCSA: `-z` = `.gz` (gzip), `-j` = `.bz2` (bzip2), `-J` = `.xz` (xz)."
  - q: "¿Qué comando `find` localiza archivos mayores a 10 MB propiedad del usuario `pedro` y los copia a `/tmp/audit`?"
    options:
      - "`find / -user pedro -size +10M -type f -exec cp -a {} /tmp/audit/ \\;`"
      - "`grep -r +10M /`"
      - "`ls -la | awk +10M`"
      - "`chmod +10M /`"
    answer: 0
    explain: "`find` evalúa tamaño (`+10M`), propietario (`-user`) y ejecuta acciones seguras con `-exec ... \\;`."
  - q: "¿Cuál es la ventaja operativa de montar un recurso remoto NFS/CIFS mediante **AutoFS** frente a `/etc/fstab` estático?"
    options:
      - "Monta el recurso automáticamente al acceder al directorio y lo desmonta tras un tiempo de inactividad sin bloquear el arranque si el servidor cae"
      - "Convierte NFS en ext4 local"
      - "Elimina la autenticación de red"
      - "Reduce el espacio en disco del servidor remoto"
    answer: 0
    explain: "AutoFS previene bloqueos del boot por NFS/Samba inalcanzables y ahorra sockets abiertos."
  - q: "¿Qué expresión `awk` imprime el usuario (campo 1) y shell (campo 7) únicamente de las líneas cuyo UID (`$3`) sea mayor o igual a 1000 en `/etc/passwd`?"
    options:
      - "`awk -F: '$3 >= 1000 {print $1, $7}' /etc/passwd`"
      - "`awk '{print $0}' /etc/group`"
      - "`sed 's/1000//g'`"
      - "`grep -v 1000`"
    answer: 0
    explain: "`-F:` fija los dos puntos como delimitador de columna en `/etc/passwd`."
---
## Para qué sirve este tema

Todo administrador GNU/Linux de nivel **RHCSA EX200** pasa buena parte de su jornada analizando registros de seguridad, transformando archivos de configuración sin abrir editores interactivos, empaquetando respaldos con fidelidad de permisos y conectando almacenamiento remoto de red mediante **NFS** o **Samba/CIFS**. Combinar **`grep`**, **`awk`**, **`sed`** y **`find`** en tuberías limpias reduce tareas manuales de horas a una sola línea reproducible, mientras que **AutoFS** elimina los bloqueos de arranque causados por montajes estáticos cuando un servidor de archivos remoto no está disponible.

## 1. Filtrado y Transformación de Texto (`grep`, `awk`, `sed`, `find`)

Cada utilidad POSIX cumple un rol especializado dentro del pipeline:

- **`grep -E`:** Filtra líneas usando expresiones regulares extendidas (alternancia `|`, cuantificadores `+`, `?`, agrupaciones). Con `-n` muestra número de línea y con `-i` ignora mayúsculas.
- **`awk`:** Procesa registros divididos en columnas (`$1`, `$2`, `$NF` para la última columna). Con `-F:` define delimitadores distintos del espacio en blanco, ideal para `/etc/passwd` o CSV.
- **`sed`:** Editor de flujo para sustituciones automatizadas; con `-i.bak` edita archivos *in-place* conservando copia de respaldo previa.
- **`find`:** Recorre jerarquías de directorios por metadatos reales (propietario `-user`, tamaño `-size +10M`, antigüedad `-mtime`) y ejecuta acciones seguras sobre cada coincidencia con `-exec ... \;` o `+`.

```bash
# Buscar intentos fallidos de SSH con regex extendida
grep -En 'Failed password|Invalid user' /var/log/secure

# Extraer usuarios humanos (UID >= 1000) y su shell desde /etc/passwd
awk -F: '$3 >= 1000 && $1 != "nobody" {print $1, $7}' /etc/passwd

# Cambiar puerto SSH in-place creando respaldo .bak
sudo sed -i.bak 's/^#Port 22/Port 2222/' /etc/ssh/sshd_config

# Localizar archivos > 10 MiB de pedro y copiarlos preservando atributos
sudo find / -user pedro -size +10M -type f -exec cp -a {} /tmp/audit/ \;
```

## 2. Empaquetado y Compresión (`tar`, `gzip`, `bzip2`, `xz`)

En RHCSA es habitual respaldar directorios completos como `/etc` o `/home` eligiendo exactamente el algoritmo de compresión solicitado y conservando permisos, ACLs y contextos SELinux (`--acls --xattrs --selinux` o `-p`).

| Algoritmo | Flag en `tar` | Extensión estándar | Velocidad vs Compresión | Comando de creación / extracción |
| :--- | :---: | :--- | :--- | :--- |
| **gzip** | `-z` | `.tar.gz` / `.tgz` | Muy rápido, compresión moderada | `tar -czvf bkp.tar.gz /etc` / `tar -xzvf` |
| **bzip2** | `-j` | `.tar.bz2` | Velocidad media, mejor compresión | `tar -cjvf bkp.tar.bz2 /etc` / `tar -xjvf` |
| **xz** | `-J` | `.tar.xz` | Más lento, máxima compresión | `tar -cJvf bkp.tar.xz /etc` / `tar -xJvf` |

Para extraer un archivo en un directorio específico sin ensuciar la ruta actual utiliza `-C`: `tar -xJvf bkp.tar.xz -C /restore/`. Si quieres listar el contenido sin extraer nada, sustituye `-c`/`-x` por **`-t`** (`tar -tf bkp.tar.gz`).

## 3. Montajes Bajo Demanda con AutoFS y Samba/CIFS

Colocar recursos remotos NFS o CIFS directamente en `/etc/fstab` sin `_netdev` o `nofail` puede congelar el arranque del servidor si el NAS está apagado, además de mantener sesiones TCP abiertas innecesariamente. **AutoFS** resuelve este problema montando el recurso únicamente cuando un usuario o servicio accede al punto de montaje y desmontándolo tras un tiempo de inactividad.

AutoFS utiliza un archivo maestro en `/etc/auto.master.d/*.autofs` que apunta a un archivo de mapa (`/etc/auto.corp`). En mapas **indirectos**, el archivo maestro indica el directorio padre (`/mnt/corp`) y el mapa declara la subcarpeta relativa (`shared`):

```bash
# 1. Instalar paquetes necesarios (RHEL/Rocky)
sudo dnf install -y autofs nfs-utils cifs-utils samba-client

# 2. Definir archivo maestro en /etc/auto.master.d/corp.autofs
echo "/mnt/corp /etc/auto.corp --timeout=120" | sudo tee /etc/auto.master.d/corp.autofs

# 3. Configurar mapa indirecto NFS y otro CIFS con archivo de credenciales seguro
sudo tee /etc/auto.corp << 'EOF'
shared    -fstype=nfs,rw,sync               10.60.0.50:/srv/shared
winshare  -fstype=cifs,credentials=/etc/smb.creds,uid=1000  ://10.60.0.51/ventas
EOF

# 4. Proteger credenciales Samba y habilitar AutoFS
sudo chmod 600 /etc/smb.creds
sudo systemctl enable --now autofs

# Probar montaje bajo demanda y verificar recursos Samba disponibles
smbclient -L //10.60.0.51 -U operador
ls -l /mnt/corp/shared
```

## Errores comunes

- Confundir las flags de compresión en `tar`: usar `-z` (gzip) cuando el requerimiento pide `.tar.bz2` (`-j`) o `.tar.xz` (`-J`).
- Crear manualmente los subdirectorios finales de AutoFS (como `/mnt/corp/shared`) cuando es el propio demonio `autofs` quien debe gestionar el punto de montaje dinámico bajo `/mnt/corp`.
- Guardar credenciales de Samba en texto plano dentro de `/etc/auto.corp` o dejar `/etc/smb.creds` con permisos `644` legibles por cualquier usuario local.
- Usar `sed -i` sobre archivos críticos como `/etc/fstab` o `/etc/ssh/sshd_config` sin validar primero la expresión con `sed '...' archivo` o guardar respaldo `.bak`.

## Checklist antes de avanzar

- [ ] Filtro texto complejo con `grep -E`, proceso columnas con `awk -F:` y edito configuraciones de forma segura con `sed`.
- [ ] Localizo archivos por propietario, tamaño y antigüedad con `find` ejecutando acciones mediante `-exec ... \;`.
- [ ] Empaqueto y extraigo archivos `.tar.gz` (`-z`), `.tar.bz2` (`-j`) y `.tar.xz` (`-J`) seleccionando destino con `-C`.
- [ ] Configuro montajes automáticos NFS y Samba/CIFS en `/etc/auto.master.d/` con credenciales protegidas (`chmod 600`).
