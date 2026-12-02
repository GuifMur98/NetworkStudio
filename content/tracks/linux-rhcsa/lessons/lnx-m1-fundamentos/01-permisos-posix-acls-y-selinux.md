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

En certificación **RHCSA EX200** y administración diaria de servidores, los fallos más frecuentes de servicios (Nginx, Apache, SMB, scripts compartidos) ocurren por **permisos heredados mal aplicados**, falta de **SGID** en carpetas grupales o etiquetas **SELinux** incorrectas tras mover archivos con `mv`.

## 1. Octales Clásicos + Permisos Especiales

| Valor Octal | Bit Especial | Efecto en Directorio / Ejecutable |
| :---: | :--- | :--- |
| **`4xxx`** | `SUID` (`u+s`) | Ejecutable corre con privilegios del propietario (ej. `/usr/bin/passwd`) |
| **`2xxx`** | `SGID` (`g+s`) | Archivos nuevos dentro del directorio heredan su grupo propietario |
| **`1xxx`** | `Sticky` (`+t`) | Solo dueño/root puede borrar archivos en directorio compartido (`/tmp`) |

## 2. ACLs POSIX y Default ACL

```bash
setfacl -m u:operador:rwx /compartido
setfacl -m d:g:redes:rx /compartido
getfacl /compartido
```

*(Al tener ACL extendida, `ls -l` muestra un signo `+` junto a los permisos, por ejemplo `drwxrwx---+`).*

## 3. Regla de Oro SELinux (`mv` vs `cp`)

`cp` crea un archivo nuevo heredando el contexto SELinux del directorio destino; **`mv` arrastra el contexto original** del directorio fuente, causando frecuentes errores *Permission Denied* en Nginx/Apache aunque `chmod` sea correcto. Corrígelo siempre con:

```bash
sudo semanage fcontext -a -t httpd_sys_content_t "/web_custom(/.*)?"
sudo restorecon -Rv /web_custom
```

## Errores comunes

- Usar `chcon` sin `semanage fcontext`: un relabel del sistema borra cambios hechos solo con `chcon`.
- Usar `chmod 777` para "arreglar" un fallo cuyo origen real era SELinux o ausencia de SGID.

## Checklist antes de avanzar

- [ ] Combinar `chmod 2770` + `setfacl -m d:g:...` en directorios colaborativos.
- [ ] Entender por qué `mv` conserva el contexto SELinux fuente.
- [ ] Aplicar `semanage fcontext` + `restorecon` en lugar de `setenforce 0`.
