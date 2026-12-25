---
title: "Usuarios, Grupos, Permisos Avanzados (umask, SUID/SGID/Sticky), sudoers y Procesos (nice/cron/timers)"
order: 13
duration: 50
objectives:
  - "Administrar cuentas locales y grupos suplementarios con `useradd`, `usermod`, `userdel`, `groupadd` y `gpasswd`, ajustando `/etc/skel` y `/etc/login.defs`."
  - "Calcular permisos predeterminados con `umask` y configurar bits especiales (`SUID`, `SGID` en directorios colaborativos y `Sticky Bit`) junto con delegación segura en `/etc/sudoers.d/`."
  - "Supervisar procesos, enviar señales (`SIGTERM`, `SIGKILL`, `SIGHUP`), ajustar prioridades (`nice`, `renice`) y programar tareas recurrentes con `at`, `cron` y `systemd timers`."
examTopics: ["EX200-2.4", "EX200-4.1", "EX200-4.2", "EX200-6.1", "EX200-6.2"]
lab: "lnx-08-sudo-envejecimiento"
quiz:
  - q: "Si un usuario tiene configurado `umask 0027`, ¿qué permisos POSIX recibirán por defecto los **directorios** y **archivos regulares** recién creados por ese usuario?"
    options:
      - "Directorios `750` (`rwxr-x---`) y archivos `640` (`rw-r-----`)."
      - "Directorios `777` y archivos `666`."
      - "Directorios `755` y archivos `644`."
      - "Directorios `700` y archivos `600`."
    answer: 0
    explain: "Los permisos base son `777` para directorios y `666` para archivos (sin bit de ejecución); restando/enmascarando `027` resulta `750` y `640` respectivamente."
  - q: "¿Qué comando añade al usuario `carlos` al grupo suplementario `wheel` sin eliminar los grupos secundarios a los que ya pertenece?"
    options:
      - "`usermod -G wheel carlos`"
      - "`usermod -aG wheel carlos`"
      - "`usermod -g wheel carlos`"
      - "`groupadd -u carlos wheel`"
    answer: 1
    explain: "Ejecutar `-G` sin `-a` (append) reemplaza toda la lista de grupos secundarios del usuario; `-aG` agrega el grupo conservando los existentes."
  - q: "¿Para qué se aplica el bit especial **SGID (`chmod 2770` o `g+s`)** sobre un directorio compartido `/srv/proyecto`?"
    options:
      - "Permite que cualquier usuario ejecute archivos como root."
      - "Hace que todo archivo o subdirectorio nuevo creado dentro herede automáticamente el grupo propietario del directorio en lugar del grupo primario del creador."
      - "Impide que el usuario `root` borre archivos dentro del directorio."
      - "Cifra automáticamente todos los archivos del directorio."
    answer: 1
    explain: "SGID sobre un directorio fuerza la herencia automática de grupo para facilitar el trabajo colaborativo en equipo, combinándose habitualmente con Sticky Bit (`3770`) si cada usuario debe proteger sus archivos frente a borrados ajenos."
  - q: "¿Qué rango válido de valores `nice` acepta Linux y cuál representa la **mayor** prioridad de planificación de CPU?"
    options:
      - "De `0` a `100`, donde `100` es mayor prioridad."
      - "De `-20` (mayor prioridad) a `+19` (menor prioridad)."
      - "De `1` a `99`, donde `99` es menor prioridad."
      - "De `-10` a `+10` únicamente."
    answer: 1
    explain: "Un valor `nice` más bajo (`-20`) significa que el proceso es menos amable y recibe más tiempo de CPU; solo `root` puede asignar valores negativos."
---
## Para qué sirve este tema

Administrar identidades, privilegios delegados, carga de CPU y tareas programadas es el corazón operativo del examen **RHCSA EX200**. Un administrador Red Hat debe ser capaz de crear entornos multiusuario seguros con colaboración grupal sin abrir permisos `777`, controlar qué comandos puede elevar cada equipo con `sudo`, detener procesos desbocados limpiamente antes de recurrir a `SIGKILL`, y programar trabajos automatizados fiables con `cron`, `at` o `systemd timers`.

## Gestión de Usuarios, Grupos y Archivos Base (`/etc/passwd`, `/etc/group`, `/etc/skel`)

- **Creación y modificación:** `useradd -m -u 2050 -G devs,wheel -s /bin/bash ana` crea el usuario con UID fijo, home inicializado desde **`/etc/skel`** (plantilla de `.bashrc`/`.bash_profile`), y grupos suplementarios. Para modificar usuarios existentes usa **`usermod -aG <grupo> <usuario>`** (nunca omitas `-a` o sobrescribirás sus grupos secundarios).
- **Eliminación segura:** `userdel ana` borra la cuenta manteniendo su directorio `/home/ana`; `userdel -r ana` elimina también su `/home` y spool de correo.
- **Grupos:** `groupadd -g 3000 proyecto` crea un grupo con GID específico; `gpasswd -a ana proyecto` y `gpasswd -d ana proyecto` añaden o quitan miembros; `id ana` y `getent passwd ana` verifican tanto usuarios locales como de dominio (SSSD/LDAP).

## `umask` y Permisos Especiales (`SUID`, `SGID`, `Sticky Bit`)

El comando `umask` define qué bits de permiso se **enmascaran (suprimen)** por defecto al crear archivos (base `666`) o directorios (base `777`). Por ejemplo, con `umask 0022`, archivos nacen como `644` (`rw-r--r--`) y directorios como `755` (`rwxr-xr-x`); con `umask 0027`, el grupo solo lee (`640`/`750`) y *otros* no tienen ningún acceso (`---`). Se configura de forma persistente en `/etc/bashrc`, `/etc/profile` o `~/.bashrc`.

| Bit Especial | Valor Octal / Simbólico | Efecto sobre Archivos | Efecto sobre Directorios |
| :--- | :--- | :--- | :--- |
| **SUID** | `4000` (`u+s`) | Ejecuta el binario con los privilegios del **propietario** del archivo (ej. `/usr/bin/passwd`) | Sin efecto |
| **SGID** | `2000` (`g+s`) | Ejecuta con privilegios del **grupo** propietario del binario | Los archivos nuevos **heredan el grupo del directorio** |
| **Sticky Bit** | `1000` (`+t`) | Sin efecto en Linux moderno | Solo el **dueño del archivo, dueño del directorio o `root`** puede borrar/renombrar archivos (ej. `/tmp`) |

```bash
# Crear directorio colaborativo con herencia de grupo (SGID) y protección anti-borrado ajeno (Sticky)
sudo groupadd equipo_net
sudo mkdir -p /srv/redes
sudo chown root:equipo_net /srv/redes
sudo chmod 3770 /srv/redes     # 2 (SGID) + 1 (Sticky) + 770 (rwxrwx---)

# Delegación granular en /etc/sudoers.d/
echo "%equipo_net ALL=(ALL) /usr/bin/systemctl restart NetworkManager, /usr/sbin/ss" | sudo tee /etc/sudoers.d/equipo_net
sudo chmod 0440 /etc/sudoers.d/equipo_net
sudo visudo -c
```

## Control de Procesos, Señales y Prioridad (`ps`, `kill`, `nice`, `renice`)

Para diagnosticar consumo de CPU/RAM se combinan **`ps aux`**, **`ps -ef`**, **`top`** y **`pgrep -a <nombre>`**:
- **Señales estándar con `kill` / `pkill`:**
  - `15` (`SIGTERM`, por defecto): solicita al proceso terminar limpiamente guardando buffers y cerrando sockets.
  - `1` (`SIGHUP`): ordena recargar archivos de configuración sin reiniciar el PID en muchos demonios.
  - `9` (`SIGKILL`): terminación inmediata forzada por el kernel (usar solo si `SIGTERM` falla, ya que puede dejar archivos corruptos).
- **Prioridad de CPU (`nice` / `renice`):** rango de **`-20`** (máxima prioridad) a **`+19`** (mínima prioridad), siendo `0` el valor estándar. Cualquier usuario puede lanzar un proceso con `nice` positivo (`nice -n 10 tar ...`), pero solo `root` puede asignar prioridades negativas o mejorar la prioridad existente con `renice -n -5 -p <PID>`.

## Tareas Programadas: `at`, `cron` y `systemd timers`

1. **Ejecución única (`at`):** requiere el servicio `atd`. Ejemplo: `echo "/usr/local/bin/check.sh" | at 02:30 tomorrow` (listar con `atq`, borrar con `atrm <id>`).
2. **Ejecución periódica clásica (`cron` / `crond`):** formato de 5 campos **`minuto hora día_mes mes día_semana comando`** (`crontab -e` por usuario, o `/etc/cron.d/` para tareas de sistema). Ejemplo: `*/15 8-18 * * 1-5 /usr/local/bin/report.sh` ejecuta cada 15 min de lunes a viernes en horario laboral.
3. **Alternativa moderna (`systemd timers`):** integra registro nativo en `journald`, dependencias de red y opción `Persistent=true` (ejecuta trabajos perdidos si el servidor estuvo apagado). Se compone de un par `<nombre>.service` + `<nombre>.timer` en `/etc/systemd/system/`, activado con `systemctl enable --now <nombre>.timer` y auditado con `systemctl list-timers --all`.

```bash
# Ejemplo de systemd timer y verificación de procesos
cat << 'EOF' | sudo tee /etc/systemd/system/limpieza.timer
[Unit]
Description=Limpieza semanal de temporales

[Timer]
OnCalendar=weekly
Persistent=true

[Install]
WantedBy=timers.target
EOF
sudo systemctl daemon-reload
systemctl list-timers --all
```

## Errores comunes

- **Usar `usermod -G grupo usuario` olvidando la bandera `-a`:** desvincula al usuario de todos sus grupos suplementarios anteriores (incluyendo `wheel`, pudiendo perder acceso `sudo`).
- **Editar `/etc/sudoers` con `nano` o `vi` sin comprobar sintaxis:** un error tipográfico deja `sudo` inutilizable en todo el servidor; utiliza siempre `visudo` o archivos modulares bajo `/etc/sudoers.d/` con permisos `0440`.
- **Escribir una tarea en `/etc/cron.d/` olvidando la columna del usuario:** a diferencia de `crontab -e`, los ficheros en `/etc/cron.d/` llevan **6 campos antes del comando** (`m h dom mon dow usuario comando`).
- **Aplicar `chmod 777` para resolver fallos de acceso en carpetas compartidas:** rompe la seguridad del sistema y falla evaluaciones automáticas; usa `SGID` (`2770` o `3770`) con pertenencia al grupo correcto.

## Checklist antes de avanzar

- [ ] Creo y modifico cuentas y grupos (`useradd`, `usermod -aG`, `groupadd`, `userdel -r`) controlando `/etc/skel`.
- [ ] Calculo permisos con `umask` y configuro `SUID`, `SGID` (`2770`) y `Sticky Bit` (`1777`/`3770`) correctamente.
- [ ] Delegan privilegios de forma segura mediante `/etc/sudoers.d/` y `visudo -c`.
- [ ] Gestiono procesos (`ps`, `kill -15/-9/-1`, `nice`/`renice`) y programo tareas con `at`, `crontab` y `systemd timers`.
