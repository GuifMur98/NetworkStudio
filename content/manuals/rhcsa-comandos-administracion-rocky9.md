---
title: "GNU/Linux & RHCSA EX200 · Administración Avanzada (Rocky Linux 9 / Ubuntu)"
order: 9
category: "Sistemas Operativos"
description: "Manual completo de preparación RHCSA EX200: systemd, logs con journald/rsyslog, tareas cron/at, gestión de paquetes dnf/rpm, redes con nmcli, firewalld, SSH por clave y Podman."
readTimeMinutes: 50
---

# Manual Técnico: Administración Linux & Preparación RHCSA EX200

La administración de servidores Enterprise Linux exige dominar con precisión quirúrgica el ciclo de arranque, la gestión elástica de almacenamiento mediante **Logical Volume Manager (LVM)**, el control de acceso obligatorio con **SELinux** en modo *Enforcing*, el filtrado de red basado en zonas con **firewalld** y la operación de contenedores **Podman** sin privilegios de `root`.

Este manual cubre en profundidad los dominios oficiales de la certificación **Red Hat Certified System Administrator (RHCSA EX200 sobre RHEL 9 / Rocky Linux 9)**, integrando la mecánica interna de cada subsistema junto con equivalencias operativas aplicables en **Ubuntu LTS** y entornos de laboratorio GNS3.

---

## 1. Arquitectura de Arranque, `systemd` y Recuperación de Contraseña `root`

![Stack de almacenamiento LVM, secuencia de arranque UEFI/GRUB2/systemd y SELinux en Rocky Linux 9](/illustrations/manuals/rhcsa-comandos-administracion-rocky9.svg)

El arranque moderno en Enterprise Linux 9 sigue una cadena determinista de cuatro fases encadenadas:
1. **Firmware UEFI / BIOS:** Inicializa el hardware y localiza el cargador EFI (`shimx64.efi` / `grubx64.efi`) en la partición ESP (`/boot/efi`).
2. **Gestor de arranque GRUB2:** Lee `/boot/grub2/grub.cfg` y los descriptores BLS en `/boot/loader/entries/`, carga en memoria el kernel comprimido (`vmlinuz`) y la imagen temporal de RAM (`initramfs`).
3. **Espacio de arranque temprano (`initramfs`):** Contiene módulos de almacenamiento (NVMe, virtio, dm-mod, LVM, XFS) necesarios para localizar el sistema de archivos raíz real, montarlo inicialmente en `/sysroot` y transferir el control mediante `switch_root`.
4. **Inicialización paralela con `systemd` (PID 1):** Monta los volúmenes definidos en `/etc/fstab`, activa sockets, procesa dependencias entre unidades (`.service`, `.mount`, `.socket`, `.timer`) y converge hacia el **`target`** predeterminado.

| Runlevel Clásico (SysVinit) | Target `systemd` Equivalente | Estado del Sistema y Uso Operativo |
| :--- | :--- | :--- |
| `0` | `poweroff.target` | Cierre ordenado de procesos, desmontaje de filesystems y apagado |
| `1` | `rescue.target` | Modo monousuario con sistemas de archivos locales montados y shell de rescate |
| `3` | `multi-user.target` | Servidor CLI multiusuario con red completa (estándar en producción) |
| `5` | `graphical.target` | Multi-usuario más gestor de pantalla Wayland/X11 |
| `6` | `reboot.target` | Reinicio controlado del sistema |
| Emergencia | `emergency.target` | Raíz montada en solo lectura (`ro`), sin red ni servicios; último recurso |

### Gestión de Unidades `systemd` y Procedimiento de Rescate en GRUB2
```bash
# Control de ciclo de vida e inspección de estado
sudo systemctl enable --now nginx
sudo systemctl restart sshd
sudo systemctl status firewalld --no-pager -l
systemctl list-units --type=service --state=failed

# Analizar árbol de dependencias y latencias de arranque por servicio
systemctl list-dependencies multi-user.target
systemd-analyze blame | head -n 15

# Consultar y modificar el target por defecto
systemctl get-default
sudo systemctl set-default multi-user.target
sudo systemctl isolate rescue.target
```

Cuando se pierde la contraseña de `root`, en el examen RHCSA se debe interrumpir el menú de **GRUB2** presionando `e` sobre la entrada del kernel activo, desplazarse al final de la línea `linux` y añadir `rd.break` (si el entorno exige consola directa sin dracut shell o tiene bloqueado `rd.break`, se emplea `rw init=/bin/bash`), pulsar `Ctrl+X` para arrancar y ejecutar la secuencia de restauración:

```bash
# Secuencia oficial tras detener el initramfs con rd.break
mount -o remount,rw /sysroot
chroot /sysroot
passwd root
touch /.autorelabel
exit
exit
```

**Por qué `touch /.autorelabel` es obligatorio:** Al ejecutar `passwd` dentro del entorno `chroot` sin que la política SELinux esté cargada en memoria por `systemd`, el archivo `/etc/shadow` recién reescrito adquiere un contexto incorrecto o `unlabeled_t`. Durante el siguiente arranque normal, si existe `/.autorelabel`, `systemd` invoca `fixfiles` antes de permitir inicios de sesión, restaurando `shadow_t` sobre `/etc/shadow` para que `sshd` y `login` puedan autenticar al usuario.

---

## 2. Almacenamiento Avanzado: GPT, LVM, Redimensionamiento en Vivo y `autofs`

En entornos corporativos y en la evaluación RHCSA, rara vez se formatean particiones crudas directamente sobre el disco físico. **LVM** introduce una capa de virtualización (*Device Mapper* en el kernel) que desacopla el almacenamiento lógico de los discos físicos subyacentes, permitiendo ampliar volúmenes en producción sin desmontar aplicaciones.

| Capa Lógica | Herramientas CLI | Rol en la Pila de Almacenamiento |
| :--- | :--- | :--- |
| **Partición GPT/MBR** | `parted`, `fdisk`, `lsblk`, `udevadm settle` | Delimita sectores del disco y marca el tipo `lvm` (`8e` en MBR) |
| **Physical Volume (PV)** | `pvcreate`, `pvs`, `pvdisplay` | Escribe la cabecera LVM al inicio del dispositivo o partición |
| **Volume Group (VG)** | `vgcreate -s 16M`, `vgs`, `vgextend` | Agrupa uno o varios PVs en un pool de bloques (*Physical Extents*, PE) |
| **Logical Volume (LV)** | `lvcreate -L 2G`, `lvextend -r`, `lvs` | Expone dispositivos de bloque virtuales en `/dev/<vg>/<lv>` |
| **Sistema de Archivos** | `mkfs.xfs`, `mkfs.ext4`, `xfs_growfs`, `resize2fs` | Estructura inodos; **XFS solo puede crecer**, `ext4` soporta crecer y reducir (desmontado) |
| **Montaje Persistente** | `/etc/fstab`, `blkid`, `mount -a`, `findmnt --verify` | Monta volúmenes por **UUID** invariable ante cambios de nombre `/dev/sdX` |

```bash
# 1. Crear tabla GPT, partición LVM de 4 GiB y sincronizar nodos udev
sudo parted -s /dev/sdb mklabel gpt mkpart primary 1MiB 4GiB set 1 lvm on
sudo udevadm settle

# 2. Inicializar Physical Volume, Volume Group (PE de 16 MiB) y Logical Volume
sudo pvcreate /dev/sdb1
sudo vgcreate -s 16M vg_app /dev/sdb1
sudo lvcreate -L 2G -n lv_logs vg_app
sudo mkfs.xfs /dev/vg_app/lv_logs

# 3. Obtener UUID e inscribir montaje persistente validado en /etc/fstab
blkid -s UUID -o value /dev/vg_app/lv_logs
sudo mkdir -p /var/log/app
echo "UUID=c8e1b2f4-9a10-4c7d-9f12-001122334455 /var/log/app xfs defaults 0 0" | sudo tee -a /etc/fstab
sudo findmnt --verify
sudo mount -a

# 4. Expandir el LV en caliente (+1 GiB) y extender el filesystem XFS con -r
sudo lvextend -r -L +1G /dev/vg_app/lv_logs
df -hT /var/log/app
```

**Salida de verificación de `vgs`, `lvs` y `df -hT`:**
```text
$ sudo lvs vg_app
  LV      VG     Attr       LSize Pool Origin Data%  Meta%  Move Log Cpy%Sync Convert
  lv_logs vg_app -wi-ao---- 3.00g

$ df -hT /var/log/app
Filesystem                  Type  Size  Used Avail Use% Mounted on
/dev/mapper/vg_app-lv_logs  xfs   3.0G   54M  3.0G   2% /var/log/app
```

### Montaje Dinámico NFS bajo Demanda con `autofs`
A diferencia de `/etc/fstab` (que mantiene conexiones NFS abiertas permanentemente y puede bloquear el arranque si falta `_netdev`), **`autofs`** intercepta accesos a un directorio mediante el módulo de kernel `autofs4` y monta el recurso compartido únicamente cuando un usuario o servicio accede a la ruta, desmontándolo automáticamente tras el tiempo de inactividad configurado:

```bash
sudo dnf install -y autofs nfs-utils
echo "/shares /etc/auto.shares --timeout=120" | sudo tee /etc/auto.master.d/shares.autofs
echo "proyectos -rw,soft,intr 10.10.20.5:/srv/nfs/proyectos" | sudo tee /etc/auto.shares
sudo systemctl enable --now autofs
ls -la /shares/proyectos
```

---

## 3. Redes (`nmcli`), `firewalld`, SELinux y Sincronización (`chrony`)

En RHEL 9 y Rocky Linux 9 desaparecieron los antiguos scripts `ifcfg-*` de `/etc/sysconfig/network-scripts/`. **NetworkManager** gestiona ahora las interfaces mediante archivos INI (*keyfiles*) ubicados en `/etc/NetworkManager/system-connections/`, que deben editarse preferiblemente mediante `nmcli` para mantener la integridad de parámetros y permisos (`600`).

```bash
# Configuración completa de interfaz estática, múltiples DNS y hostname FQDN
sudo nmcli con show
sudo nmcli con mod "eth0" ipv4.addresses "10.10.10.50/24" \
  ipv4.gateway "10.10.10.1" \
  ipv4.dns "8.8.8.8 1.1.1.1" \
  ipv4.method manual \
  connection.autoconnect yes
sudo nmcli con up "eth0"
sudo hostnamectl set-hostname srv-rocky01.empresa.local

# Reglas en firewalld (frontend dinámico sobre nftables) con Rich Rules
sudo firewall-cmd --get-active-zones
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --permanent --add-port=8080/tcp
sudo firewall-cmd --permanent --add-rich-rule='rule family="ipv4" source address="10.10.10.0/24" service name="ssh" accept'
sudo firewall-cmd --reload
sudo firewall-cmd --list-all
```

### SELinux en Modo `Enforcing`: Contextos, Puertos y Booleanos
Desactivar SELinux (`disabled` o `permissive` permanente) anula una de las protecciones de contención más importantes del kernel Linux y descalifica automáticamente tareas de examen RHCSA. SELinux opera bajo **Control de Acceso Obligatorio (MAC)** mediante etiquetado de tipos (*Type Enforcement*): un proceso con contexto `httpd_t` solo puede leer archivos etiquetados como `httpd_sys_content_t` y escuchar en puertos etiquetados como `http_port_t`.

| Herramienta SELinux | Propósito Técnico | Ejemplo Práctico |
| :--- | :--- | :--- |
| `getenforce` / `setenforce 1` | Verifica o fuerza modo `Enforcing` en tiempo real | `getenforce` → `Enforcing` |
| `ls -Z` / `ps -eZ` / `ss -Z` | Muestra etiquetas `usuario:rol:tipo:nivel` | `ls -Zd /var/www/html` |
| `semanage fcontext -a` | Registra regla persistente de contexto para rutas custom | `sudo semanage fcontext -a -t httpd_sys_content_t '/srv/web(/.*)?'` |
| `restorecon -Rv` | Aplica al disco los contextos declarados en la política | `sudo restorecon -Rv /srv/web` |
| `semanage port -a` | Autoriza un puerto TCP/UDP no estándar para un demonio | `sudo semanage port -a -t http_port_t -p tcp 82` |
| `setsebool -P` | Activa/desactiva capacidades del servicio de forma persistente | `sudo setsebool -P httpd_can_network_connect on` |

```bash
# Sincronización NTP con chrony y persistencia de journald tras reinicios
sudo timedatectl set-timezone America/Mexico_City
sudo chronyc sources -v
sudo mkdir -p /var/log/journal
sudo systemctl restart systemd-journald
journalctl -u sshd -p err -b --no-pager
```

---

## 4. Automatización (`cron`, `at`), Paquetes `dnf`/`rpm` y Contenedores Podman

Los administradores de infraestructura combinan tareas programadas clásicas (`cron` para recurrencias fijas y `at` para ejecuciones diferidas únicas), gestión de software RPM/DNF y despliegue de servicios contenerizados con **Podman** en modo *rootless* (sin demonio privilegiado central, aislando cada contenedor mediante *user namespaces* del kernel).

```bash
# Crontab: respaldo diario a las 02:30 AM (minuto hora día_mes mes día_semana)
# 30 2 * * * /usr/local/bin/backup_configs.sh
crontab -l

# Tarea única diferida dentro de 15 minutos con 'at'
echo "/usr/local/bin/check_disk.sh" | at now + 15 minutes
atq

# Repositorios DNF e inspección forense de paquetes RPM
sudo dnf config-manager --add-repo http://repo.local/BaseOS
sudo dnf install -y tcpdump nmap-ncat podman policycoreutils-python-utils
rpm -qf /usr/sbin/sshd      # Identifica qué paquete instaló un binario
rpm -qc openssh-server      # Lista archivos de configuración del paquete

# Contenedor rootless Podman con volumen montado y re-etiquetado SELinux (:Z)
mkdir -p ~/webdata
echo "<h1>RHCSA Podman OK</h1>" > ~/webdata/index.html
podman run -d --name web-lab -p 8080:80 \
  -v ~/webdata:/usr/share/nginx/html:Z \
  docker.io/library/nginx:alpine

# Generar unidad systemd de usuario persistente aunque el usuario cierre sesión
mkdir -p ~/.config/systemd/user
podman generate systemd --new --files --name web-lab
mv container-web-lab.service ~/.config/systemd/user/
loginctl enable-linger $USER
systemctl --user daemon-reload
systemctl --user enable --now container-web-lab.service
```

---

## 5. Caso Práctico Resuelto: Publicar Servidor Web en Ruta y Puerto No Estándar

**Escenario:** En un servidor Rocky Linux 9 con SELinux en modo `Enforcing` y `firewalld` activo, se requiere desplegar Nginx sirviendo contenido desde `/srv/portal` en el puerto `8082/tcp`. Tras configurar `nginx.conf`, `systemctl start nginx` falla con `Permission denied` al intentar enlazar el socket y, tras corregirlo, las peticiones HTTP devuelven `403 Forbidden`.

**Diagnóstico y solución ordenada:**
1. **Validar puerto libre:** `sudo ss -tulnp | grep 8082` confirma que ningún otro servicio ocupa el puerto.
2. **Diagnosticar denegaciones SELinux:** `sudo ausearch -m AVC -ts recent` revela dos eventos `AVC denied`: uno sobre `name_bind` en puerto `8082` (`unreserved_port_t`) y otro sobre `read` en `/srv/portal` (`var_t`).
3. **Etiquetar el puerto en la política SELinux:** `sudo semanage port -a -t http_port_t -p tcp 8082`.
4. **Etiquetar persistentemente la carpeta web y restaurar inodos:**
   `sudo semanage fcontext -a -t httpd_sys_content_t '/srv/portal(/.*)?'`
   `sudo restorecon -Rv /srv/portal`
5. **Abrir el puerto en `firewalld` y reiniciar servicio:**
   `sudo firewall-cmd --permanent --add-port=8082/tcp && sudo firewall-cmd --reload`
   `sudo systemctl restart nginx && curl -I http://localhost:8082`

---

## Errores Comunes y Troubleshooting en Producción

1. **El servidor entra en `Emergency Mode` tras editar `/etc/fstab`:** Ocurre por un error tipográfico en el UUID, tipo de filesystem o ruta de montaje, o por montar un recurso NFS/SMB sin la opción `_netdev` (lo que intenta montarlo antes de levantar la red). **Solución:** Validar siempre cualquier cambio con `sudo findmnt --verify` y `sudo mount -a` antes de reiniciar.
2. **`chmod 777` temporal o deshabilitar SELinux por frustración:** Rompe la postura de seguridad y falla auditorías. **Solución:** Inspeccionar siempre `ausearch -m AVC -ts recent` o `sealert -a /var/log/audit/audit.log` para identificar en segundos el booleano o contexto exacto requerido.
3. **Permisos rotos en carpetas compartidas de equipo:** Los archivos nuevos heredan el grupo primario del creador impidiendo acceso a colegas. **Solución:** Aplicar SGID y ACL predeterminada:
   `chgrp equipo /srv/compartido && chmod 2770 /srv/compartido && setfacl -m d:g:equipo:rwx /srv/compartido`.
4. **Contenedor Podman rootless se detiene al cerrar sesión SSH:** Sin *lingering*, `systemd --user` finaliza al cerrar la última sesión interactiva del usuario. **Solución:** Ejecutar `loginctl enable-linger <usuario>`.
5. **Reglas de `firewall-cmd` desaparecen tras reiniciar:** Se aplicaron en runtime omitiendo `--permanent` (o viceversa, se añadió `--permanent` olvidando `firewall-cmd --reload`). **Solución:** Ejecutar siempre `--permanent` seguido de `--reload` y validar con `firewall-cmd --list-all`.

---

## Checklist de Dominio y Verificación Rápida

- [ ] Cambias el `default.target` de `systemd` y recuperas la contraseña de `root` vía GRUB2 incluyendo `touch /.autorelabel`.
- [ ] Creas particiones GPT, `pvcreate`, `vgcreate`, `lvcreate`, formateas `XFS`/`ext4`, agregas por UUID en `/etc/fstab`, verificas con `findmnt --verify` y expandes en caliente con `lvextend -r`.
- [ ] Configuras interfaces estáticas con `nmcli`, reglas y *Rich Rules* en `firewalld`, y sincronización NTP con `chronyc`.
- [ ] Resuelves bloqueos SELinux de rutas, puertos y booleanos sin abandonar el modo `Enforcing`.
- [ ] Programas tareas `cron`/`at`, gestionas repositorios DNF y despliegas contenedores rootless Podman con persistencia `systemd` y `enable-linger`.
