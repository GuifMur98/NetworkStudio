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
## Herramientas POSIX Esenciales de Productividad y Automatización
Todo ingeniero de infraestructura ahorra horas automatizando búsqueda, limpieza de configuración y respaldos sin interfaces gráficas:
- **grep con regex:** `grep -En 'Failed password|Invalid user' /var/log/auth.log`
- **awk en columnas:** `ss -tulpn | awk 'NR>1 {print $1, $5}'`
- **sed en edición in-place:** `sed -i 's/^#Port 22/Port 2222/' /etc/ssh/sshd_config`
- **find + tar:** `find /var/log -name "*.log" -mtime -1 -exec tar -czvf /backup/logs-hoy.tar.gz {} +`

## Compartición Samba/CIFS y AutoFS Bajo Demanda
Para montar automáticamente `/srv/remoto` solo cuando un usuario hace `cd /mnt/corp/shared`:
1. Archivo maestro `/etc/auto.master.d/corp.autofs`: `/mnt/corp /etc/auto.corp`
2. Mapa `/etc/auto.corp`: `shared -fstype=nfs,rw,sync 10.60.0.50:/srv/shared` (o `-fstype=cifs,credentials=/etc/smb.creds`).
3. `systemctl enable --now autofs`. Al dejar de usarlo unos minutos, el demonio desmonta automáticamente sin consumo ocioso.
