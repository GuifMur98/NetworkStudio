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
## Control de Acceso Obligatorio (MAC) con SELinux
Cuando el soporte de un servidor bloquea a Nginx sirviendo contenido desde `/webcorp` en el puerto `8088`, la causa casi nunca es `chmod 755` sino **SELinux Enforcing**:
1. **Verificar estado:** `getenforce` y `/etc/selinux/config` (`SELINUX=enforcing`).
2. **Etiquetar directorio personalizado (persistente):**
```bash
semanage fcontext -a -t httpd_sys_content_t "/webcorp(/.*)?"
restorecon -Rv /webcorp
ls -Zd /webcorp
```
3. **Autorizar puerto TCP personalizado:**
```bash
semanage port -l | grep http_port_t
semanage port -a -t http_port_t -p tcp 8088
```
4. **Booleanos y Diagnóstico AVC:**
```bash
getsebool -a | grep httpd
setsebool -P httpd_can_network_connect on
ausearch -m avc -ts recent
```
Nunca resuelvas incidentes dejando `setenforce 0`; identifica si falló la etiqueta `fcontext`, un `port`, o un `bool` y corrígelo limpiamente.
