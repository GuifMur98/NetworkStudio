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
## Para qué sirve este tema

Cuando heredas un servidor sin credenciales de administrador, un servicio bloquea el inicio o una actualización altera el kernel predeterminado, saber intervenir el gestor de arranque **GRUB2** y los **targets de `systemd`** es la diferencia entre recuperar el sistema en cinco minutos o perder el acceso completo. En la certificación **RHCSA EX200**, la recuperación de contraseña `root` mediante `rd.break` suele ser la primera tarea práctica obligatoria: si no la resuelves con limpieza (incluyendo el reetiquetado SELinux), no puedes realizar ninguna de las tareas posteriores del examen.

## 1. Flujo de Arranque Linux, GRUB2 y Análisis de Latencia

El proceso de arranque moderno sigue una cadena secuencial: firmware (**UEFI/BIOS**) -> cargador **GRUB2** -> carga de **kernel `vmlinuz`** e imagen temporal **initramfs** -> montaje del raíz real y transferencia de control a **`systemd` (`PID 1`)**. Para medir cuánto tarda cada fase y detectar unidades lentas tras el inicio, utiliza `systemd-analyze`:

```bash
# Consultar tiempo total de kernel, initrd y userspace
systemd-analyze
# Listar las 10 unidades que más retrasaron el arranque
systemd-analyze blame | head -n 10
```

Cuando necesites ajustar parámetros persistentes del kernel o el tiempo de espera del menú de arranque (por ejemplo `GRUB_TIMEOUT=2` o parámetros de consola), edita `/etc/default/grub` y regenera el archivo de configuración definitivo según la distribución (en RHEL 9 con entradas BLS usa `--update-bls-cmdline` o `grubby` cuando modifiques argumentos del kernel):

```bash
# En RHEL 9 / Rocky Linux 9 (BIOS o UEFI con BLS)
sudo grub2-mkconfig -o /boot/grub2/grub.cfg
# Para actualizar argumentos de kernel en todas las entradas de arranque:
sudo grubby --update-kernel=ALL --args="quiet"

# En Debian / Ubuntu 24.04
sudo update-grub
```

## 2. Targets de `systemd` y Modos de Rescate

Los **targets** definen el estado operativo al que converge `systemd`. Es fundamental diferenciar `systemctl isolate` (cambio temporal en caliente durante la sesión actual) de `systemctl set-default` (enlace simbólico persistente en `/etc/systemd/system/default.target` para futuros reinicios).

| Target `systemd` | Propósito operativo | Red y servicios multiusuario | Cuándo utilizarlo |
| :--- | :--- | :--- | :--- |
| **`graphical.target`** | Entorno completo con gestor gráfico | Activos | Estaciones de trabajo o servidores con GUI |
| **`multi-user.target`** | Consola multiusuario estándar (CLI) | Activos | Servidores en producción (menor consumo de RAM/CPU) |
| **`rescue.target`** | Sesión monousuario con `/` montado en `rw` | Desactivados | Reparar archivos de configuración o paquetes rotos |
| **`emergency.target`** | Shell mínima con `/` montado en solo lectura (`ro`) | Desactivados (ni siquiera monta `fstab` completo) | Corregir un `/etc/fstab` dañado que impide arrancar |

```bash
# Consultar el target predeterminado y cambiar a modo servidor sin GUI
systemctl get-default
sudo systemctl set-default multi-user.target

# Pasar en caliente a modo rescate para mantenimiento sin reiniciar
sudo systemctl isolate rescue.target
```

## 3. Recuperación de Contraseña `root` con `rd.break` y SELinux

Si olvidaste la contraseña de `root`, el parámetro **`rd.break`** interrumpe el arranque justo al final del `initramfs`, antes de entregar el control a `systemd`. En ese instante, el sistema raíz real del servidor se encuentra montado bajo `/sysroot` en **modo solo lectura (`ro`)** y el demonio de políticas SELinux aún no está aplicando etiquetas automáticamente sobre nuevas escrituras en `/etc/shadow`.

Sigue esta secuencia exacta en Enterprise Linux (RHEL / Rocky):

1. Reinicia el equipo y, en el menú de GRUB2, detén el contador con las flechas y pulsa **`e`** sobre la entrada principal del kernel.
2. Localiza la línea que comienza por `linux` (o `linuxefi`), muévete al final con **`Ctrl+e`** y añade **`rd.break`** al final de los argumentos (en sistemas Ubuntu sin dracut/SELinux suele usarse `rw init=/bin/bash`).
3. Presiona **`Ctrl+x`** para arrancar hacia el prompt de emergencia `switch_root:/#`.
4. Ejecuta los comandos exactos para remontar en escritura, entrar al entorno real, cambiar la clave y programar el reetiquetado SELinux:

```bash
mount -o remount,rw /sysroot
chroot /sysroot
passwd root
touch /.autorelabel
exit
exit
```

El paso **`touch /.autorelabel`** es indispensable en RHEL/Rocky con SELinux `Enforcing`: al cambiar la contraseña dentro del `chroot`, `/etc/shadow` se reescribe con un contexto incorrecto (`unlabeled_t` o `shadow_t` perdido). Si omites `/.autorelabel`, el proceso de login local rechazará incluso la contraseña recién cambiada porque `systemd`/`login` no podrá leer `/etc/shadow`. Al ejecutar el segundo `exit`, el sistema continúa el arranque, reetiqueta automáticamente los contextos y queda operativo con la nueva contraseña.

## Errores comunes

- Olvidar `mount -o remount,rw /sysroot`, provocando que `passwd root` falle con *Authentication token manipulation error* al estar el disco en solo lectura.
- Omitir `touch /.autorelabel` en RHEL/Rocky Linux: el cambio de clave parece exitoso dentro de `chroot`, pero el sistema rechaza el inicio de sesión al terminar de arrancar.
- Usar `systemctl isolate multi-user.target` creyendo que cambia el arranque permanente, en lugar de `systemctl set-default multi-user.target`.
- Editar `/etc/default/grub` sin ejecutar después `grub2-mkconfig` (o `update-grub`), dejando sin efecto los nuevos valores de `GRUB_TIMEOUT` o parámetros del kernel.

## Checklist antes de avanzar

- [ ] Diagnostico demoras de arranque con `systemd-analyze` y `systemd-analyze blame`.
- [ ] Distingo `systemctl isolate` (efímero) de `systemctl set-default` (persistente) y las diferencias entre `rescue.target` y `emergency.target`.
- [ ] Regenero la configuración de GRUB2 correctamente tras modificar `/etc/default/grub`.
- [ ] Ejecuto de memoria y sin errores el procedimiento completo `rd.break` -> `remount,rw` -> `chroot /sysroot` -> `passwd` -> `touch /.autorelabel`.
