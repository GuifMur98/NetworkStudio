---
title: "GRUB2, Systemd Targets y Recuperación de Root Password (rd.break)"
order: 8
duration: 40
objectives:
  - "Gestionar `systemctl get-default`, `set-default` (`multi-user.target` vs `graphical.target`) y analizar tiempos de arranque con `systemd-analyze`."
  - "Modificar parámetros de kernel en GRUB2 (`/etc/default/grub` -> `grub2-mkconfig`) con seguridad."
  - "Ejecutar el procedimiento oficial RHCSA de recuperación de contraseña root usando `rd.break`, `chroot /sysroot` y `/.autorelabel`."
examTopics: ["GRUB2", "rd.break", "Systemd-Targets"]
lab: "lnx-28-grub2-rd-break-root-recovery"
quiz:
  - q: "Tras cambiar la contraseña root dentro de `chroot /sysroot` durante un arranque con `rd.break` en RHEL/Rocky Linux, ¿qué archivo crítico debe crearse antes de reiniciar?"
    options:
      - "`touch /.autorelabel` para que SELinux reetiquete `/etc/shadow` correctamente al arrancar"
      - "`touch /etc/nologin`"
      - "`rm /etc/fstab`"
      - "`chmod 000 /etc/passwd`"
    answer: 0
    explain: "Al editar `/etc/shadow` desde el initramfs sin demonio SELinux cargado, el archivo pierde su contexto; sin `/.autorelabel`, el login local fallará en Enforcing."
  - q: "¿Por qué es necesario ejecutar `mount -o remount,rw /sysroot` en el entorno de emergencia `rd.break`?"
    options:
      - "Porque el initramfs monta el sistema raíz real bajo `/sysroot` en modo solo lectura (`ro`) por defecto"
      - "Porque `/sysroot` es una memoria swap"
      - "Para borrar los registros de journald"
      - "Para compilar el kernel"
    answer: 0
    explain: "Sin remontar `/sysroot` en `rw`, `passwd` devolverá error de sistema de archivos read-only."
  - q: "¿Qué comando cambia el modo de arranque predeterminado de un servidor Linux para iniciar siempre en consola sin entorno gráfico?"
    options:
      - "systemctl set-default multi-user.target"
      - "systemctl isolate rescue.target"
      - "telinit 0"
      - "grub2-install --force"
    answer: 0
    explain: "`set-default` actualiza el symlink `/etc/systemd/system/default.target`; `isolate` solo cambia la sesión actual sin persistencia."
  - q: "¿Qué comando genera el archivo actualizado `/boot/grub2/grub.cfg` tras modificar `/etc/default/grub` (ej. `GRUB_TIMEOUT=2`)?"
    options:
      - "grub2-mkconfig -o /boot/grub2/grub.cfg (o `update-grub` en Debian/Ubuntu)"
      - "systemctl restart grubd"
      - "partprobe"
      - "passwd --rebuild"
    answer: 0
    explain: "Editar `/etc/default/grub` no surte efecto hasta regenerar el `grub.cfg` con `grub2-mkconfig` o `update-grub`."
---
## Control de Arranque Systemd y GRUB2
- Consultar objetivo predeterminado: `systemctl get-default`
- Pasar a modo servidor CLI: `systemctl set-default multi-user.target`
- Medir latencia de boot: `systemd-analyze blame`
- Configurar timeout en `/etc/default/grub` (`GRUB_TIMEOUT=5`) y regenerar con `update-grub` (Ubuntu/Debian) o `grub2-mkconfig -o /boot/grub2/grub.cfg` (RHEL).

## Procedimiento Exacto `rd.break` (Recuperación de Acceso)
1. En el menú GRUB al arrancar, pulsa **`e`** sobre la entrada principal del kernel.
2. Busca la línea `linux` / `linuxefi`, ve al final (`Ctrl+e`) y añade **`rd.break`** (o en Ubuntu `init=/bin/bash`). Pulsa **`Ctrl+x`**.
3. En el prompt `switch_root:/#` ejecuta en orden exacto:
```bash
mount -o remount,rw /sysroot
chroot /sysroot
passwd root
touch /.autorelabel
exit
exit
```
El sistema reetiquetará contextos SELinux si aplica y arrancará listo con la nueva clave root.
