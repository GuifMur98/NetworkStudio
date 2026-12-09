---
title: "Gestión de Servicios systemd, Targets de Arranque, Logs journald y Procesos"
order: 2
duration: 45
objectives:
  - "Controlar unidades `systemd` (start, enable --now, mask), targets (`multi-user.target` vs `graphical.target`) y timers."
  - "Consultar registros de kernel/servicios con `journalctl` persistente y ajustar prioridades `nice`/`renice`."
  - "Diagnosticar fallos de servicios y arranque en Enterprise Linux (Rocky 9 / Ubuntu 24.04)."
examTopics: ["RHCSA-2.1", "RHCSA-2.2"]
lab: "lnx-11-systemd-targets"
quiz:
  - q: "¿Qué diferencia hay entre 'systemctl disable nginx' y 'systemctl mask nginx'?"
    options:
      - "disable quita el inicio automático en el boot pero permite arrancarlo manualmente o por dependencia; mask enlaza la unidad a /dev/null impidiendo cualquier arranque"
      - "mask desinstala el paquete RPM"
      - "disable borra /etc/nginx"
      - "Son exactamente iguales"
    answer: 0
    explain: "Mask bloquea por completo un servicio (crea symlink a /dev/null) para evitar que otro socket o dependencia lo inicie por error."
  - q: "¿Qué comando muestra únicamente los registros de errores desde el arranque actual del servicio sshd en journald?"
    options:
      - "journalctl -u sshd -b -p err"
      - "cat /etc/systemd/sshd.conf"
      - "systemctl status --all"
      - "dmesg --delete"
    answer: 0
    explain: "-u filtra unidad, -b limita al boot actual y -p err filtra prioridad error o superior."
  - q: "¿Cómo cambia el target por defecto de servidor Linux a modo texto multiusuario sin entorno gráfico?"
    options:
      - "systemctl set-default multi-user.target"
      - "init 0"
      - "grubby --remove-kernel"
      - "chmod 000 /usr/bin/X"
    answer: 0
    explain: "'multi-user.target' equivale al clásico runlevel 3 de servidor CLI (sin GUI)."
  - q: "¿Qué rango válido acepta la prioridad de planificación CPU 'nice' en Linux y qué valor da MAYOR prioridad?"
    options:
      - "-20 a +19, donde -20 tiene la máxima prioridad de CPU y +19 la mínima"
      - "0 a 100, donde 100 es máxima"
      - "-10 a +10 únicamente"
      - "1 a 10 donde 10 es máxima"
    answer: 0
    explain: "Cuanto menor (más negativo, hasta -20) es el valor nice, mayor prioridad recibe del planificador CFS; solo root puede asignar valores negativos."
---
## Para qué sirve este tema

Cuando un servicio crítico como Nginx, PostgreSQL o `sshd` no arranca tras un reinicio programado, o cuando un proceso desbocado consume toda la CPU del servidor, dominar **`systemd`**, **`journald`** y la gestión de procesos marca la diferencia entre una caída prolongada y una recuperación limpia en minutos. En **RHCSA EX200**, `systemd` actúa como proceso `PID 1` encargado de inicializar el espacio de usuario en paralelo, supervisar dependencias y centralizar los registros binarios del sistema desde el primer segundo de arranque.

## 1. Arquitectura de Unidades `systemd` y Ciclo de Vida

En Linux moderno, cada recurso gestionado por `systemd` se describe mediante un archivo de **unidad** (`.service`, `.socket`, `.target`, `.timer`, `.mount`). Las definiciones originales instaladas por paquetes RPM/DEB residen en `/usr/lib/systemd/system/` y **no deben editarse directamente** porque una actualización del paquete las sobrescribiría; cualquier personalización persistente se ubica en `/etc/systemd/system/` (o mediante drop-ins con `systemctl edit <unidad>`).

Es fundamental distinguir entre desactivar, detener y enmascarar un servicio:

| Acción (`systemctl`) | Efecto en sesión actual | Efecto en el próximo arranque | ¿Puede ser iniciado por otra unidad o socket? |
| :--- | :--- | :--- | :--- |
| **`stop`** | Detiene el proceso inmediatamente | Sin cambios (si estaba `enabled`, arrancará) | Sí, manualmente o por dependencia |
| **`disable`** | No detiene el proceso en ejecución | Elimina el enlace simbólico del target de arranque | Sí, manualmente o por activación de socket |
| **`enable --now`** | Inicia el servicio de inmediato | Crea el enlace simbólico para arranque automático | Activo de forma permanente |
| **`mask`** | No detiene por sí solo (usar junto a `stop`) | Enlaza la unidad hacia `/dev/null` | **No**, bloqueado totalmente salvo `unmask` |

```bash
# Habilitar e iniciar un servicio web en una sola instrucción
sudo systemctl enable --now nginx

# Comprobar estado detallado, dependencias y últimas líneas del log
systemctl status nginx --no-pager
systemctl is-enabled nginx

# Bloquear completamente un servicio conflictivo (ej. postfix o firewalld en lab)
sudo systemctl stop postfix
sudo systemctl mask postfix
```

## 2. Targets de Arranque y Prioridades de CPU (`nice` / `renice`)

Los **targets** reemplazan a los antiguos *runlevels* de SysVinit agrupando conjuntos de unidades. En servidores sin entorno gráfico se utiliza **`multi-user.target`** (equivalente al runlevel 3), mientras que estaciones de trabajo usan **`graphical.target`** (runlevel 5). Para cambiar de modo únicamente en la sesión actual usa `systemctl isolate multi-user.target`; para hacerlo permanente tras reiniciar, emplea `systemctl set-default multi-user.target` (lo cual actualiza el enlace `/etc/systemd/system/default.target`).

Cuando necesitas ejecutar respaldos pesados o compresiones sin degradar aplicaciones interactivas, el planificador **CFS (Completely Fair Scheduler)** permite ajustar la prioridad **nice** en un rango de **`-20`** (máxima prioridad de CPU) hasta **`+19`** (mínima prioridad; valor por defecto `0`). Cualquier usuario sin privilegios puede bajar su propia prioridad (`+1` a `+19`), pero solo `root` puede asignar valores negativos o mejorar la prioridad de procesos existentes:

```bash
# Consultar y fijar el target predeterminado de servidor CLI
systemctl get-default
sudo systemctl set-default multi-user.target

# Lanzar un empaquetado de respaldo con baja prioridad CPU (nice +15)
nice -n 15 tar -czf /backup/logs.tar.gz /var/log

# Ajustar en caliente la prioridad de un proceso ya en ejecución (PID 1420)
sudo renice -n -5 -p 1420
ps -eo pid,ni,comm --sort=ni | head -n 10
```

## 3. Registro Centralizado con `journald` Persistente

Por defecto en algunas instalaciones mínimas, `systemd-journald` almacena los eventos binarios únicamente en memoria volátil (`/run/log/journal/`), perdiendo todo historial tras un reinicio. Para habilitar almacenamiento **persistente** en disco basta con crear el directorio `/var/log/journal` con los permisos adecuados o declarar `Storage=persistent` en `/etc/systemd/journald.conf` y reiniciar el demonio:

```bash
# Activar persistencia de logs journald entre reinicios
sudo mkdir -p /var/log/journal
sudo systemd-tmpfiles --create --prefix /var/log/journal
sudo systemctl restart systemd-journald

# Filtrar errores críticos del arranque actual para sshd o de la última hora
journalctl -u sshd -b -p err
journalctl -u nginx --since "1 hour ago" -p warning --no-pager
journalctl --disk-usage
```

Los filtros más útiles para diagnóstico rápido combinan `-u` (unidad), `-b` (arranque actual, o `-b -1` para el arranque previo tras un fallo), `-p` (`emerg`, `alert`, `crit`, `err`, `warning`, `info`) y `--since` / `--until` con fechas explícitas o relativas.

## Errores comunes

- Ejecutar `systemctl enable nginx` sin `--now` pensando que el servicio ya está corriendo y escuchando en el puerto.
- Confundir `systemctl disable` con `systemctl mask`: un servicio deshabilitado aún puede arrancar si otro servicio lo requiere o recibe tráfico en un `.socket`.
- Buscar registros de un reinicio fallido sin haber habilitado previamente `/var/log/journal`, encontrando el historial vacío.
- Creer que un valor `nice` positivo (`+15`) otorga mayor prioridad cuando en realidad cede CPU frente a procesos con `nice` menor o negativo.

## Checklist antes de avanzar

- [ ] Distingo con claridad `stop`, `disable`, `enable --now` y `mask`/`unmask` en `systemd`.
- [ ] Cambio el objetivo predeterminado del sistema con `systemctl set-default multi-user.target` y verifico con `get-default`.
- [ ] Configuro `/var/log/journal` persistente y filtro incidencias con `journalctl -u`, `-b`, `-p` y `--since`.
- [ ] Ajusto prioridades de CPU con `nice` y `renice` respetando el rango `-20` a `+19`.
