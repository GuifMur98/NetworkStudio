---
title: "Permisos Linux, Bit Especiales (SUID/SGID/Sticky), ACLs POSIX y SELinux"
order: 1
duration: 45
objectives:
  - "Calcular permisos octales/simbólicos incluyendo permisos especiales SUID (4), SGID (2) y Sticky Bit (1)."
  - "Aplicar listas de control de acceso granulares (`setfacl` / `getfacl`) por usuario y grupo específico."
  - "Gestionar etiquetas de contexto SELinux con `semanage fcontext` y `restorecon`."
examTopics: ["RHCSA-1.1", "RHCSA-1.2"]
lab: "lnx-07-permisos-acl"
quiz:
  - q: "¿Qué efecto produce aplicar el permiso SGID (chmod g+s o 2770) sobre un directorio compartido de proyecto?"
    options:
      - "Todo archivo o subdirectorio nuevo creado dentro hereda automáticamente el grupo propietario del directorio padre"
      - "Hace que el directorio sea público para escritura sin autenticación"
      - "Borra archivos mayores a 10 MB"
      - "Ejecuta archivos dentro con UID 0"
    answer: 0
    explain: "SGID en directorios es indispensable en entornos multiusuario para mantener coherencia de grupo en carpetas compartidas."
  - q: "¿Qué hace el Sticky Bit (1777, visible como 't' al final de /tmp) en un directorio?"
    options:
      - "Impide que un usuario borre o renombre archivos de otros usuarios dentro del directorio (solo dueño del archivo, dueño del dir o root pueden)"
      - "Cifra los nombres de archivo"
      - "Desactiva los enlaces simbólicos"
      - "Impide crear archivos nuevos"
    answer: 0
    explain: "Aunque todos tengan permiso de escritura en /tmp, Sticky Bit evita que un usuario elimine archivos ajenos."
  - q: "¿Qué comando otorga lectura/escritura (`rwX`) al usuario específico 'carlos' sobre `/srv/proyecto` sin alterar el grupo ni otros?"
    options:
      - "setfacl -m u:carlos:rwX /srv/proyecto"
      - "chown carlos /srv/proyecto"
      - "chmod 777 /srv/proyecto"
      - "usermod -aG wheel carlos"
    answer: 0
    explain: "ACLs POSIX (setfacl/getfacl) asignan permisos finos adicionales por usuario o grupo manteniendo intacto el modelo clásico UGO."
  - q: "Tras crear o mover archivos a `/srv/web` y definir una regla `semanage fcontext`, ¿qué comando aplica la etiqueta correcta en disco?"
    options:
      - "restorecon -Rv /srv/web"
      - "chgrp -R apache /srv/web"
      - "systemctl restart network"
      - "umask 022"
    answer: 0
    explain: "semanage fcontext registra la política persistente y restorecon re-etiqueta el árbol de directorios físico conforme a dicha política."
---
## Para qué sirve este tema

En la certificación **RHCSA EX200** y en la administración cotidiana de servidores GNU/Linux (RHEL, Rocky Linux, AlmaLinux y Ubuntu), gran parte de las incidencias en servicios como Nginx, Apache, Samba o tareas programadas se debe a **permisos heredados mal configurados**, ausencia del bit **SGID** en directorios colaborativos o **etiquetas SELinux incompatibles** tras mover archivos con `mv`. Comprender cómo interactúan el modelo clásico POSIX (Usuario, Grupo, Otros), las **ACLs extendidas** y el control obligatorio **SELinux** permite resolver fallos de acceso sin recurrir jamás a malas prácticas como `chmod 777` o `setenforce 0`.

## 1. Modelo UGO, `umask` y Permisos Especiales

Cada archivo o directorio posee tres clases de permisos: propietario (`u`), grupo (`g`) y otros (`o`), combinados con lectura (`r=4`), escritura (`w=2`) y ejecución/travesía (`x=1`). Al crear un recurso nuevo, el kernel resta la máscara `umask` de los permisos base (`666` para archivos, `777` para directorios). Con `umask 022` (típico en cuentas del sistema), un archivo nace con `644` y un directorio con `755`; con `umask 002` (habitual en usuarios estándar de RHEL), el grupo mantiene escritura (`664` y `775`).

Sobre estos tres dígitos octales se añade un cuarto dígito al inicio para los **bits especiales**:

| Valor Octal | Bit Especial | Símbolo (`ls -l`) | Efecto en Archivo Ejecutable | Efecto en Directorio |
| :---: | :--- | :---: | :--- | :--- |
| **`4xxx`** | `SUID` (`u+s`) | `s` / `S` en usuario | Se ejecuta con el EUID del dueño del binario (ej. `/usr/bin/passwd`) | Sin efecto estándar en Linux |
| **`2xxx`** | `SGID` (`g+s`) | `s` / `S` en grupo | Se ejecuta con el EGID del grupo del binario | Archivos y subdirectorios nuevos heredan el grupo del directorio padre |
| **`1xxx`** | `Sticky` (`+t`) | `t` / `T` en otros | Ignorado en archivos modernos | Solo el dueño del archivo, el dueño del directorio o `root` pueden borrar/renombrar |

Una letra **mayúscula** (`S` o `T`) indica que el bit especial está activo pero falta el permiso de ejecución (`x`) subyacente; por ejemplo, `chmod 2770 /srv/redes` produce `drwxrws---`, mientras que `chmod 2660` mostraría `drw-rwS---`, impidiendo atravesar la carpeta.

## 2. ACLs POSIX y Default ACL

El modelo UGO resulta insuficiente cuando un directorio pertenece al grupo `redes`, pero también requiere acceso de lectura para `auditor` y escritura puntual para el usuario `operador` sin alterar el grupo principal. Para ello se utilizan las **Listas de Control de Acceso (ACLs)** mediante `setfacl` y `getfacl`:

```bash
# Crear directorio colaborativo con grupo heredado (SGID)
sudo mkdir -p /srv/proyecto
sudo chown root:redes /srv/proyecto
sudo chmod 2770 /srv/proyecto

# Otorgar acceso rwx puntual al usuario operador y lectura por defecto al grupo soporte
sudo setfacl -m u:operador:rwx /srv/proyecto
sudo setfacl -m g:soporte:rx /srv/proyecto
sudo setfacl -m d:g:redes:rwx,d:u:operador:rx /srv/proyecto

# Verificar ACLs aplicadas y máscara efectiva
getfacl /srv/proyecto
ls -ld /srv/proyecto
```

Al consultar `ls -ld`, aparecerá un signo `+` al final de los permisos (`drwxrws---+`), señal inequívoca de que existen reglas extendidas. Ten presente el papel de la entrada **`mask::`** en `getfacl`: actúa como techo máximo de permisos efectivos para cualquier usuario nombrado, grupo nombrado o grupo propietario. Si ejecutas `chmod 750` después de asignar ACLs, la máscara se restringe a `r-x` y bloqueará la escritura incluso si `u:operador` tenía `rwx`. Las reglas con prefijo `d:` (*default ACL*) solo aplican en directorios y se heredan automáticamente hacia nuevos archivos y subdirectorios creados en su interior. Para limpiar todas las ACLs de un objeto se usa `setfacl -b <ruta>`.

## 3. Regla de Oro SELinux (`mv` vs `cp`)

Aunque los permisos POSIX y las ACLs permitan lectura, en sistemas con **SELinux en modo `Enforcing`** el kernel valida además el tipo de contexto (`type`) del proceso frente al contexto del archivo en disco. Aquí ocurre el tropiezo más habitual entre administradores:

- **`cp` (copiar):** Crea un inodo nuevo en el destino y hereda automáticamente el contexto SELinux definido para el directorio padre destino.
- **`mv` (mover):** Conserva el inodo (dentro del mismo filesystem) y **arrastra el contexto original** de origen. Si mueves `/root/index.html` (contexto `admin_home_t`) hacia `/var/www/html/`, Apache/Nginx (`httpd_t`) recibirá *Permission Denied* (HTTP 403) aunque `chmod 644` esté perfecto.

Para corregirlo de forma persistente nunca dependas solo de `chcon`, ya que sus cambios desaparecen ante un `restorecon` o un reetiquetado completo. Registra primero la regla en la base de políticas y luego aplícala al sistema de archivos:

```bash
# Definir regla persistente para directorio web personalizado
sudo semanage fcontext -a -t httpd_sys_content_t "/web_custom(/.*)?"
# Aplicar el contexto en disco según la política registrada
sudo restorecon -Rv /web_custom
# Confirmar etiquetas finales
ls -Z /web_custom
```

## Errores comunes

- Usar `chcon` sin `semanage fcontext`: un comando `restorecon` posterior o un `/.autorelabel` al reiniciar revertirá los contextos al valor predeterminado.
- Aplicar `chmod 777` para intentar resolver un fallo cuyo origen real era SELinux o la falta de bit `x` en un directorio padre.
- Modificar permisos con `chmod` después de `setfacl` sin revisar `getfacl`, reduciendo inadvertidamente la máscara efectiva `mask::`.
- Asignar `2770` en un directorio compartido sin asegurarse de que el comando `setfacl -m d:...` mantenga el acceso de los colaboradores en subcarpetas nuevas.

## Checklist antes de avanzar

- [ ] Calculo permisos octales de 4 dígitos combinando SUID (`4`), SGID (`2`) y Sticky Bit (`1`) con UGO.
- [ ] Configuro directorios compartidos con `chmod 2770` y valido permisos efectivos y `mask::` mediante `getfacl`.
- [ ] Aplico ACLs puntuales y heredables (`setfacl -m u:...` y `d:g:...`) sin romper permisos base.
- [ ] Comprendo por qué `mv` preserva el contexto SELinux fuente y lo corrijo de forma permanente con `semanage fcontext` + `restorecon -Rv`.
