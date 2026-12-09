---
title: "SELinux Práctico: Modos, semanage fcontext/port, Booleanos y Diagnóstico AVC"
order: 7
duration: 45
objectives:
  - "Alternar modos Enforcing/Permissive en caliente (`setenforce`) y persistirlos en `/etc/selinux/config`."
  - "Etiquetar rutas no estándar con `semanage fcontext` + `restorecon -Rv` y habilitar puertos personalizados con `semanage port`."
  - "Activar booleanos críticos (`setsebool -P`) y diagnosticar denegaciones AVC con `ausearch` / `sealert`."
examTopics: ["SELinux", "semanage", "restorecon", "AVC"]
lab: "lnx-27-selinux-fcontext-semanage"
quiz:
  - q: "¿Qué ocurre cuando copias con `mv` un archivo desde `/root/index.html` hacia `/var/www/html/` en un sistema con SELinux Enforcing?"
    options:
      - "Conserva su contexto original `admin_home_t` y Nginx/Apache recibe Permission Denied (403) hasta restaurar `httpd_sys_content_t` con `restorecon`"
      - "Apache cambia automáticamente a Enforcing off"
      - "El archivo se borra al moverlo"
      - "`mv` siempre reescribe el contexto según destino"
    answer: 0
    explain: "`cp` hereda el contexto del directorio destino, mientras `mv` preserva el contexto de origen. `restorecon -v` lo corrige."
  - q: "¿Por qué usar `semanage fcontext -a -t httpd_sys_content_t '/srv/web(/.*)?'` + `restorecon -Rv /srv/web` en lugar de `chcon` únicamente?"
    options:
      - "`semanage fcontext` guarda la regla en la política SELinux permanente para sobrevivir a `restorecon` o un autorelabel futuro, mientras `chcon` es temporal"
      - "`chcon` requiere reiniciar el kernel"
      - "`semanage` deshabilita SELinux"
      - "`chcon` solo funciona en Windows"
    answer: 0
    explain: "Si alguien ejecuta `restorecon` o reetiqueta el sistema, los cambios hechos solo con `chcon` se pierden."
  - q: "Quieres ejecutar Apache/Nginx en el puerto TCP `8282` con SELinux Enforcing. ¿Qué comando autoriza ese socket?"
    options:
      - "semanage port -a -t http_port_t -p tcp 8282"
      - "firewall-cmd --add-port=8282/tcp solamente"
      - "setenforce 0 definitivo"
      - "chmod 777 /etc/httpd"
    answer: 0
    explain: "Incluso con firewalld abierto, SELinux bloquea `bind()` a puertos no etiquetados en `http_port_t`."
  - q: "¿Qué flag de `setsebool` vuelve persistente el cambio de un booleano (ej. `httpd_can_network_connect`) tras reiniciar?"
    options:
      - "`-P` (`setsebool -P httpd_can_network_connect on`)"
      - "`-F`"
      - "`-R`"
      - "`--now`"
    answer: 0
    explain: "Sin `-P`, el booleano regresa a su valor por defecto en el siguiente reinicio."
---
## Para qué sirve este tema

En Enterprise Linux (RHEL 9, Rocky Linux 9, AlmaLinux), **SELinux (Security-Enhanced Linux)** implementa un Control de Acceso Obligatorio (**MAC**) que complementa los permisos tradicionales DAC (`chmod`/`chown`). Incluso si un demonio como `httpd`, `nginx` o `sshd` se ejecuta con privilegios o los permisos POSIX son `755`, el kernel denegará cualquier lectura de archivo, enlace de puerto TCP o conexión de red que viole la política `targeted`. En el examen **RHCSA EX200**, deshabilitar SELinux o dejarlo en `Permissive` invalida automáticamente las tareas evaluadas; dominar `fcontext`, `port`, booleanos y el diagnóstico de eventos AVC es imprescindible para operar servidores seguros en producción.

## 1. Modos de Operación y Configuración Persistente

SELinux opera en tres estados globales que conviene distinguir claramente antes de intervenir un servidor:

- **`Enforcing`:** Estado obligatorio en producción y en el examen. Aplica las reglas de la política y registra cada bloqueo en los logs de auditoría.
- **`Permissive`:** No bloquea operaciones, pero sigue generando alertas AVC (*Access Vector Cache*) en `/var/log/audit/audit.log`. Es útil exclusivamente durante diagnósticos breves para identificar qué etiquetas faltan sin detener el servicio.
- **`Disabled`:** Desactiva por completo el etiquetado en el kernel. Pasar de `Disabled` a `Enforcing` exige un reinicio completo con reetiquetado del sistema de archivos (`touch /.autorelabel`), ya que los archivos creados mientras estaba apagado carecen de atributos extendidos.

En caliente se consulta con `getenforce` o `sestatus` y se alterna entre `Enforcing` y `Permissive` con `setenforce 1` o `setenforce 0`. La persistencia tras reiniciar se define en `/etc/selinux/config` mediante la directiva `SELINUX=enforcing`.

## 2. Etiquetado Persistente de Rutas (`fcontext`) y Puertos (`port`)

Cuando un servicio web sirve archivos desde una ruta no estándar como `/webcorp` o escucha en un puerto distinto de `80` o `443` (por ejemplo `8088/tcp`), fallará al arrancar o devolverá *Permission Denied* hasta actualizar dos elementos de la política mediante `semanage`:

| Herramienta | Propósito | Persistencia | Comando de ejemplo |
| :--- | :--- | :--- | :--- |
| **`chcon`** | Cambia manualmente el contexto de un archivo | Temporal (se pierde con `restorecon`) | `chcon -t httpd_sys_content_t /webcorp/index.html` |
| **`semanage fcontext`** | Registra regla de contexto en la política local | Persistente | `semanage fcontext -a -t httpd_sys_content_t "/webcorp(/.*)?"` |
| **`restorecon`** | Aplica la política guardada sobre los archivos | Aplica etiquetas definitivas en disco | `restorecon -Rv /webcorp` |
| **`semanage port`** | Autoriza puertos TCP/UDP para un tipo de servicio | Persistente | `semanage port -a -t http_port_t -p tcp 8088` |

Observa la expresión regular `"/webcorp(/.*)?"`: cubre tanto el directorio `/webcorp` como todo archivo o subdirectorio contenido dentro de él. Si utilizas un puerto que ya estaba asignado a otro tipo en `semanage port -l`, debes usar `-m` (*modify*) en lugar de `-a` (*add*) o elegir un puerto libre.

```bash
# 1. Confirmar modo actual y contexto actual de la ruta
getenforce
ls -Zd /webcorp

# 2. Etiquetar ruta personalizada para Nginx/Apache y restaurar
sudo semanage fcontext -a -t httpd_sys_content_t "/webcorp(/.*)?"
sudo restorecon -Rv /webcorp

# 3. Verificar puertos permitidos para HTTP y autorizar 8088/tcp
sudo semanage port -l | grep -w http_port_t
sudo semanage port -a -t http_port_t -p tcp 8088
```

## 3. Booleanos y Diagnóstico de Denegaciones AVC

Los **booleanos SELinux** actúan como interruptores dinámicos dentro de la política para habilitar capacidades opcionales de un servicio sin escribir módulos personalizados (por ejemplo, permitir que Apache se conecte a una base de datos remota, acceda a `/home` o envíe correo). Para consultar y activar un booleano de forma permanente, es obligatorio añadir el flag `-P`; de lo contrario, el cambio desaparecerá al reiniciar:

```bash
# Listar booleanos relacionados con HTTP y su estado actual
getsebool -a | grep httpd
semanage boolean -l | grep httpd_can_network_connect

# Activar conexión saliente de red para httpd de manera persistente
sudo setsebool -P httpd_can_network_connect on

# Inspeccionar denegaciones AVC recientes en auditoría
sudo ausearch -m avc -ts recent
sudo sealert -a /var/log/audit/audit.log
```

Cuando un servicio falla silenciosamente, `ausearch -m avc -ts recent` muestra el proceso origen (`scontext`), el recurso destino (`tcontext`), la clase (`dir`, `file`, `tcp_socket`) y el permiso denegado (`read`, `name_bind`, `name_connect`). Si tienes instalado `setroubleshoot-server`, `sealert` traduce esa línea técnica en la acción exacta (`restorecon`, `setsebool -P` o `semanage port`) para resolver la incidencia de raíz.

## Errores comunes

- Dejar `setenforce 0` o `SELINUX=permissive` como "solución" definitiva tras un incidente, anulando la protección MAC del servidor.
- Escribir mal el patrón de `semanage fcontext` (olvidar `(/.*)?`), dejando los archivos internos sin la etiqueta heredada tras `restorecon -Rv`.
- Ejecutar `setsebool` sin `-P`: el servicio funciona en la sesión actual, pero vuelve a bloquearse después de reiniciar el servidor.
- Abrir únicamente el puerto en `firewall-cmd` olvidando `semanage port -a`, lo que provoca que `nginx` o `httpd` ni siquiera logren ejecutar `bind()` al arrancar.

## Checklist antes de avanzar

- [ ] Verifico el estado de SELinux con `getenforce` y mantengo `SELINUX=enforcing` en `/etc/selinux/config`.
- [ ] Aplico etiquetas persistentes con `semanage fcontext -a` seguido de `restorecon -Rv`.
- [ ] Autorizo puertos personalizados mediante `semanage port -a -t <tipo> -p tcp <puerto>`.
- [ ] Activo booleanos con `setsebool -P` y analizo bloqueos reales usando `ausearch -m avc -ts recent`.
