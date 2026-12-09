---
title: "Chrony NTP, Perfiles Tuned, Políticas chage/sudoers y Virtualización KVM"
order: 12
duration: 45
objectives:
  - "Configurar la sincronización horaria de alta precisión con Chrony (`/etc/chrony.conf`, `chronyc`) y gestionar zonas horarias con `timedatectl`."
  - "Optimizar parámetros de kernel, E/S y energía en tiempo real aplicando perfiles de rendimiento mediante `tuned-adm`."
  - "Aplicar políticas de caducidad de contraseñas (`chage`), bloqueo de cuentas, delegación segura de privilegios (`visudo -f`) y administración básica de máquinas virtuales KVM con `virsh`."
examTopics: ["EX200 3.7", "EX200 6.3", "EX200 7.2"]
lab: "lnx-14-chrony-tuned"
quiz:
  - q: "En `/etc/chrony.conf`, ¿qué propósito cumple la palabra clave `iburst` al final de una línea `server` o `pool`?"
    options:
      - "Envía una ráfaga rápida inicial de paquetes NTP al arrancar para sincronizar el reloj en pocos segundos en lugar de esperar varios intervalos de sondeo"
      - "Cifra el tráfico UDP 123 con TLS 1.3"
      - "Desactiva el reloj de hardware (RTC) permanentemente"
      - "Convierte el servidor Linux en un servidor Stratum 0 atómico"
    answer: 0
    explain: "Sin `iburst`, Chrony puede tardar varios minutos en reunir suficientes muestras para disciplinar el reloj tras un reinicio."
  - q: "¿Qué combinación de opciones de `chage` fija un máximo de 90 días de validez para la contraseña, exige 7 días de aviso previo y bloquea la cuenta automáticamente el `2027-06-30` para el usuario `alumna`?"
    options:
      - "`chage -M 90 -W 7 -E 2027-06-30 alumna`"
      - "`chage -m 90 -I 7 -d 2027-06-30 alumna`"
      - "`usermod -M 90 -W 7 -e 2027-06-30 alumna`"
      - "`passwd -x 90 -w 7 -u 2027-06-30 alumna`"
    answer: 0
    explain: "`-M` establece días máximos, `-W` días de advertencia antes de expirar y `-E` la fecha absoluta de caducidad de la cuenta."
  - q: "Si ejecutas `tuned-adm recommend` en una máquina virtual RHEL 9 recién desplegada, ¿qué perfil sugiere por defecto el demonio `tuned` y cómo lo aplicas?"
    options:
      - "Sugiere `virtual-guest` y se activa con `tuned-adm profile virtual-guest`"
      - "Sugiere `powersave` y se activa con `systemctl mask tuned`"
      - "Sugiere `laptop-battery` y se activa editando `/etc/fstab`"
      - "Sugiere `desktop` y requiere recompilar el kernel"
    answer: 0
    explain: "`tuned-adm recommend` inspecciona el entorno hardware/hipervisor y `tuned-adm profile <nombre>` aplica de inmediato el perfil persistente."
  - q: "¿Cuál es la práctica recomendada en RHEL 9 para otorgar permisos `sudo` sin contraseña a un grupo llamado `ops` sin corromper `/etc/sudoers`?"
    options:
      - "Crear un archivo modular con `visudo -f /etc/sudoers.d/ops` conteniendo `%ops ALL=(ALL) NOPASSWD: ALL`"
      - "Editar `/etc/passwd` cambiando el UID del grupo `ops` a `0`"
      - "Modificar `/etc/sudoers` con `cat >>` sin validar sintaxis"
      - "Asignar SUID al binario `/bin/bash`"
    answer: 0
    explain: "`visudo -f` valida la sintaxis antes de guardar en `/etc/sudoers.d/`, evitando errores que bloqueen completamente el comando `sudo` en todo el servidor."
---
## Para qué sirve este tema

Un servidor Linux empresarial puede tener almacenamiento LVM impecable y reglas SELinux estrictas, pero si su reloj está desfasado unos minutos fallará la autenticación Kerberos/Active Directory, expirarán tokens TLS y la correlación de logs será inutilizable. Asimismo, sin un perfil de rendimiento **Tuned** adecuado, una carga intensiva de red o base de datos desperdicia ancho de banda de disco o ciclos de CPU. Por otro lado, el cumplimiento de seguridad exige controlar cuándo caducan las contraseñas (`chage`), delegar privilegios con el principio de mínimo privilegio (`sudoers.d`) y, en entornos de infraestructura o virtualización, operar máquinas virtuales KVM con **`libvirt` y `virsh`**.

Esta lección integra cuatro competencias clave evaluadas en **RHCSA EX200 (objetivos 3.7, 6.3 y 7.2)**: sincronización horaria con **Chrony**, ajuste dinámico con **Tuned**, endurecimiento de cuentas/sudo y administración básica de hipervisores **KVM**.

## 1. Sincronización Horaria con Chrony y `timedatectl`

En RHEL 9, **Chrony** (`chronyd`) reemplaza por completo al antiguo demonio `ntpd`. A diferencia de `ntpd`, Chrony converge mucho más rápido ante conexiones intermitentes o máquinas virtuales suspendidas, y ajusta la frecuencia del reloj suavemente (*slew*) evitando saltos bruscos hacia atrás que corromperían bases de datos o compilaciones.

Su archivo maestro es **`/etc/chrony.conf`**. En el examen RHCSA suele pedirse apuntar a un servidor NTP específico del aula (por ejemplo `classroom.example.com` o `172.25.250.254`) utilizando la opción **`iburst`**.

```bash
# 1. Configurar zona horaria y activar NTP con timedatectl
sudo timedatectl set-timezone America/Mexico_City
sudo timedatectl set-ntp true
timedatectl

# 2. Configurar /etc/chrony.conf apuntando al servidor NTP corporativo
# (Asegúrate de comentar los pools externos si el nodo está aislado)
sudo grep -E "^(server|pool)" /etc/chrony.conf
# Ejemplo de línea dentro de /etc/chrony.conf:
# server 172.25.250.254 iburst

# 3. Reiniciar chronyd y auditar sincronización en tiempo real
sudo systemctl enable --now chronyd
sudo systemctl restart chronyd
chronyc sources -v
chronyc tracking
```

Al inspeccionar `chronyc sources -v`, observa los símbolos de las dos primeras columnas:
- **`^`** indica servidor remoto (`=` es par simétrico, `#` es reloj local).
- **`*`** señala la fuente **actualmente seleccionada como referencia activa** (`+` es fuente combinada aceptable, `?` es inalcanzable, `x` indica reloj falso o descartado).

## 2. Optimización Dinámica del Sistema con `tuned`

El demonio **`tuned`** monitoriza el hardware y ajusta de forma persistente parámetros `sysctl` del kernel, planificadores de disco (*I/O schedulers*), políticas de CPU (*cpufreq governor*) y transparencia de páginas grandes (*THP*).

| Perfil `tuned` | Caso de uso óptimo | Ajustes internos destacados |
| :--- | :--- | :--- |
| **`throughput-performance`** | Servidores físicos de cómputo, almacenamiento o red de alto caudal | Desactiva ahorro agresivo de energía, fija governor `performance`, ajusta *dirty ratios* |
| **`virtual-guest`** | Máquinas virtuales en KVM, VMware, Cloud o GNS3 (recomendado por defecto en VMs) | Reduce `vm.swappiness`, optimiza readahead y latencias de disco virtual |
| **`virtual-host`** | Servidores bare-metal que ejecutan hipervisores KVM/libvirt | Optimiza caché de páginas sucias para múltiples huéspedes simultáneos |
| **`balanced`** | Equipos multipropósito donde importa consumo y respuesta | Balance dinámico entre frecuencia de CPU y ahorro energético |
| **`network-latency`** | Enrutadores Linux, firewalls o cargas de baja latencia | Deshabilita *C-states* profundos y ajusta colas de red |
| **`powersave`** | Estaciones o servidores secundarios con prioridad de bajo consumo | Activa ahorro energético en CPU, PCIe y discos |

```bash
# Verificar estado del servicio tuned
sudo systemctl enable --now tuned

# Listar perfiles disponibles y consultar qué perfil recomienda el sistema
tuned-adm list
tuned-adm active
tuned-adm recommend

# Aplicar el perfil recomendado o uno específico (persistente tras reboot)
sudo tuned-adm profile throughput-performance
tuned-adm verify
```

## 3. Envejecimiento de Cuentas (`chage`), Bloqueo y `sudoers` Seguro

La gestión de ciclo de vida de identidades en RHEL 9 no termina con `useradd`. Las auditorías de seguridad exigen políticas de rotación de contraseñas almacenadas en `/etc/shadow` y manipuladas de forma segura con **`chage`** (nunca editando `/etc/shadow` a mano).

| Bandera de `chage` | Campo en `/etc/shadow` | Significado operativo |
| :--- | :--- | :--- |
| **`-m <días>`** | Mínimo entre cambios | Días mínimos obligatorios antes de poder volver a cambiar la clave (`0` = sin restricción) |
| **`-M <días>`** | Validez máxima | Días máximos antes de exigir cambio obligatorio (ej. `90`) |
| **`-W <días>`** | Advertencia previa | Días de aviso al iniciar sesión antes de que caduque la contraseña (ej. `7`) |
| **`-I <días>`** | Inactividad tras expirar | Días de gracia tras vencer `-M` antes de deshabilitar completamente la cuenta |
| **`-E <YYYY-MM-DD>`** | Expiración absoluta | Fecha exacta en que la cuenta de usuario queda bloqueada (`-E -1` elimina caducidad) |
| **`-d 0`** | Último cambio | Fuerza al usuario a cambiar su contraseña en el **próximo inicio de sesión** |
| **`-l <usuario>`** | Lectura | Muestra en formato legible todas las fechas y parámetros vigentes de la cuenta |

Para cuentas de servicio o usuarios que no deben abrir shell interactivo (como cuentas dedicadas a SFTP o demonios), asigna **`/sbin/nologin`** (`usermod -s /sbin/nologin svc_backup`). Para suspender temporalmente un acceso existente sin borrar el usuario, utiliza **`usermod -L usuario`** (bloquea el hash en `/etc/shadow` anteponiendo `!`) y **`usermod -U usuario`** para desbloquearlo; ten en cuenta que si el usuario autentica por clave pública SSH, también conviene bloquear la cuenta con `chage -E 0` o revocar su `authorized_keys`.

### Delegación segura con `visudo -f /etc/sudoers.d/`

Jamás modifiques `/etc/sudoers` directamente con editores sin validación. Crea archivos independientes dentro de `/etc/sudoers.d/` usando **`visudo -f`**, que ejecuta una comprobación sintáctica antes de escribir en disco:

```bash
# Aplicar política de caducidad de contraseñas y consultar resultado
sudo chage -M 90 -m 7 -W 14 -I 5 -E 2027-12-31 operador1
sudo chage -l operador1

# Definir política por defecto para NUEVOS usuarios futuros en /etc/login.defs
grep -E "^PASS_(MAX|MIN|WARN)_DAYS" /etc/login.defs

# Crear regla sudoers modular para el grupo 'sysadmins' sin pedir contraseña
echo "%sysadmins ALL=(ALL) NOPASSWD: ALL" | sudo tee /etc/sudoers.d/sysadmins
sudo chmod 0440 /etc/sudoers.d/sysadmins
sudo visudo -c
```

## 4. Administración Básica de Virtualización KVM con `libvirt` y `virsh`

Aunque la línea moderna de EX200 enfatiza contenedores Podman, conocer la gestión de máquinas virtuales **KVM** mediante **`libvirtd`** (`virtqemud` en arquitectura modular de RHEL 9) y la consola **`virsh`** sigue siendo esencial en infraestructura bare-metal y laboratorios empresariales:

- **Desplegar una VM por CLI (`virt-install`):**
  ```bash
  sudo dnf install -y qemu-kvm libvirt virt-install virt-viewer
  sudo systemctl enable --now libvirtd

  # Crear VM RHEL 9 de 2 vCPU, 2 GiB RAM y disco QCOW2 de 20 GiB
  sudo virt-install \
    --name vm-app01 \
    --memory 2048 --vcpus 2 \
    --disk path=/var/lib/libvirt/images/vm-app01.qcow2,size=20 \
    --cdrom /var/lib/libvirt/images/rhel9.iso \
    --network network=default \
    --os-variant rhel9.0 \
    --graphics none --console pty,target_type=serial
  ```
- **Operación del ciclo de vida con `virsh`:**
  ```bash
  virsh list --all                # Listar todas las VMs (activas y apagadas)
  virsh start vm-app01            # Encender una VM
  virsh shutdown vm-app01         # Apagado limpio vía ACPI (destroy fuerza corte eléctrico)
  virsh autostart vm-app01        # Configurar arranque automático junto con el host
  virsh dominfo vm-app01          # Consultar CPU, RAM, UUID y estado de autostart
  ```

## Errores comunes

- **Dejar `pool` externos activos en `/etc/chrony.conf` en redes aisladas:** Si no hay Internet, `chronyd` intenta consultar servidores externos y retrasa o ensucia las pruebas; comenta los pools públicos y deja solo el servidor NTP interno con `iburst`.
- **Confundir `usermod -L` con bloqueo total de SSH por clave:** `usermod -L` solo invalida el hash de contraseña, pero no impide que un usuario con clave SSH en `~/.ssh/authorized_keys` entre al sistema; combina `usermod -L` con `chage -E 1970-01-02` (o `0`) para deshabilitar la cuenta íntegramente.
- **Dejar archivos en `/etc/sudoers.d/` con permisos `0644` o extensión con punto (`backup.bak`):** `sudo` ignora archivos que terminen en `~` o contengan un punto `.` en el nombre, y rechaza archivos con permisos de escritura para grupo u otros; usa nombres simples sin extensión y permisos `0440`.
- **Aplicar un perfil `tuned` sin comprobar compatibilidad o persistencia:** Verifica siempre `tuned-adm active` y `tuned-adm verify` tras cambiar el perfil para confirmar que los valores `sysctl` se aplicaron sin errores.

## Checklist antes de avanzar

- [ ] Configuro la zona horaria con `timedatectl`, edito `/etc/chrony.conf` con `iburst` y verifico la selección activa (`^*`) en `chronyc sources -v`.
- [ ] Listo, recomiendo y aplico perfiles de rendimiento persistentes con `tuned-adm`.
- [ ] Administro envejecimiento de contraseñas (`chage -M/-m/-W/-I/-E/-l`), cuentas sin shell (`/sbin/nologin`) y archivos modulares en `/etc/sudoers.d/` validados con `visudo -c`.
- [ ] Controlo el ciclo de vida y autoarranque de máquinas virtuales KVM mediante `virsh` y `virt-install`.
