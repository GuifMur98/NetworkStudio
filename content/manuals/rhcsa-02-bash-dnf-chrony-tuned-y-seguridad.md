---
title: "RHCSA EX200 (RHEL 9) · Bash Scripting, DNF/AppStream, Chrony, Tuned y Seguridad de Cuentas"
order: 36
category: "Sistemas Operativos"
description: "Manual técnico de referencia RHEL 9 / Rocky Linux 9 para RHCSA EX200: automatización profesional en Bash, repositorios DNF/AppStream/RPM, sincronización NTP con Chrony, perfiles Tuned, políticas chage/sudoers y administración KVM."
readTimeMinutes: 45
---

# Manual Técnico: Automatización Bash, Software DNF/RPM, Chrony, Tuned y Seguridad en RHEL 9

En la operación de infraestructuras **Enterprise Linux 9** (**RHEL 9**, **Rocky Linux 9** y **AlmaLinux 9**) y dentro de la evaluación práctica **Red Hat Certified System Administrator (RHCSA EX200)**, la estabilidad de un servidor no depende únicamente de configurar almacenamiento LVM, red o SELinux una sola vez. Un administrador senior debe construir automatismos reproducibles en **Bash**, mantener la cadena de suministro de software mediante **DNF, AppStream y RPM**, garantizar una referencia temporal determinista con **Chrony**, ajustar la respuesta del kernel con **Tuned**, endurecer identidades mediante **chage** y **sudoers** y administrar máquinas virtuales **KVM** con `libvirt`.

Este manual profundiza en la mecánica interna de cada subsistema, explica qué ocurre bajo el capó del kernel y de los demonios en `/usr/sbin`, proporciona configuraciones completas listas para producción y resuelve un caso clínico integral de ingeniería de sistemas.

---

## 1. Arquitectura Integrada de Operación RHEL 9 (EX200)

![Ingeniería RHEL 9 / RHCSA EX200: Bash Scripting, DNF, Chrony, Tuned y Seguridad](/illustrations/manuals/rhcsa-02-bash-dnf-chrony-tuned-y-seguridad.svg)

Los cinco pilares presentados en el diagrama arquitectónico trabajan de forma coordinada sobre el mismo plano de control de **RHEL 9**:

1. **Capa de Automatización (`Bash`):** El intérprete `/bin/bash` recibe llamadas del usuario, de `cron` o de `systemd`, procesa parámetros posicionales, evalúa condiciones mediante descriptores POSIX y devuelve códigos de salida (`0–255`) auditables.
2. **Capa de Paquetería (`DNF` + `AppStream` + `RPM`):** `dnf` consulta índices SQLite/XML en `BaseOS` y `AppStream`, resuelve el grafo de dependencias con la librería **`libsolv`** e invoca a `librpm` para escribir binarios en el sistema de archivos y registrar metadatos criptográficos en `/var/lib/rpm`.
3. **Capa Temporal (`Chrony` + `timedatectl`):** `systemd-timedated` controla la zona horaria (`/etc/localtime`) y el estado RTC, mientras `chronyd` disciplina la deriva de frecuencia del reloj del kernel mediante el protocolo NTP (UDP `123`).
4. **Capa de Rendimiento (`Tuned`):** El demonio `tuned` detecta hardware o hipervisor y aplica dinámicamente conjuntos de parámetros `sysctl`, planificadores de bloques (`mq-deadline`, `none`) y gobernadores de CPU (`performance`, `powersave`).
5. **Capa de Identidad y Virtualización (`chage` / `sudoers` / `KVM`):** `passwd` y `chage` manipulan campos temporales de `/etc/shadow` consumidos por **PAM** (`pam_unix`), `sudo` evalúa reglas modulares en `/etc/sudoers.d/` y `libvirtd`/`virtqemud` orquesta invitados KVM sobre QEMU.

---

## 2. Mecánica Interna de Bash Scripting y Control Estricto de Errores

### Cómo ejecuta el kernel un script Bash

Cuando un proceso invoca la llamada al sistema `execve("/usr/local/bin/audit.sh", ...)`, el kernel lee los primeros bytes del archivo. Si detecta la firma mágica `#!` (*shebang*) seguida de `/bin/bash`, sustituye el binario objetivo por `/bin/bash` y le pasa la ruta del script más sus argumentos originales. Si el archivo carece de `#!` o contiene retornos de carro Windows (`\r\n`), el kernel falla con `ENOEXEC` o intenta buscar `/bin/bash^M`, provocando el clásico error *bad interpreter: No such file or directory*.

Una vez lanzado, Bash procesa las líneas en fases estrictas: tokenización, expansión de llaves (`{1..5}`), expansión de parámetros (`"$1"`, `"${VAR:-default}"`), sustitución de comandos (`$(cmd)`), división de palabras (*word splitting* según `$IFS`) y expansión de rutas (*globbing*). Por este motivo, encerrar cada variable entre comillas dobles (`"$var"`) inhibe el *word splitting* y el *globbing* involuntario, preservando cadenas con espacios o caracteres especiales.

### Comparativa de constructos críticos en Bash

| Constructo / Variable | Comportamiento interno en Bash | Cuándo usarlo y advertencia operativa |
| :--- | :--- | :--- |
| **`[[ ... ]]`** vs **`[ ... ]`** | `[[` es palabra clave del parser; `[` es binario/builtin `test` sujeto a expansión de shell | Usa siempre `[[ ... ]]` en scripts `#!/bin/bash` (soporta `&&`, `\|\|`, `=~` regex y no falla con variables vacías) |
| **`"$@"`** vs **`"$*"`** | `"$@"` produce N palabras exactas; `"$*"` fusiona todo usando el primer carácter de `$IFS` | Usa `"$@"` en bucles `for arg in "$@"` y al reenviar parámetros a otro binario |
| **`-eq` / `-ne` / `-lt`** | Conversión a entero con signo para comparación aritmética | Exclusivo para números enteros; usar `==` o `!=` para cadenas de texto |
| **`set -euo pipefail`** | Activa `errexit` (`-e`), `nounset` (`-u`) y fallo propagado en tuberías (`pipefail`) | Estándar profesional; recuerda proteger comandos de prueba esperables con `if` o `\|\| true` |
| **`while IFS= read -r line`** | Desactiva recorte de espacios (`IFS=`) y evita interpretar `\` como escape (`-r`) | Forma única segura de leer archivos línea a línea; redirige con `< archivo` al final de `done` |

### Script de auditoría y evaluación estilo EX200

El siguiente script completo combina argumentos posicionales, validación de aridad, `case`, bucle `for`, lectura de salida de comandos con `$()` y control explícito de códigos de retorno (`exit 0/1/2`):

```bash
#!/bin/bash
# /usr/local/bin/ex200_healthcheck.sh — Validador integral de servicios y rutas RHEL 9
set -uo pipefail

USO="Uso: $0 <modo: services|paths|all> [servicio_extra ...]"

if [[ $# -lt 1 ]]; then
    echo "$USO" >&2
    exit 2
fi

MODO="$1"
shift
EXTRAS=("$@")
FALLOS=0

revisar_servicios() {
    local lista=("sshd" "chronyd" "tuned" "firewalld")
    if [[ ${#EXTRAS[@]} -gt 0 ]]; then
        lista+=("${EXTRAS[@]}")
    fi

    for svc in "${lista[@]}"; do
        if systemctl is-active --quiet "$svc"; then
            printf "[OK]   Servicio %-15s activo\n" "$svc"
        else
            printf "[FAIL] Servicio %-15s inactivo o inexistente\n" "$svc" >&2
            FALLOS=$((FALLOS + 1))
        fi
    done
}

revisar_rutas() {
    local rutas=("/etc/chrony.conf" "/etc/yum.repos.d" "/etc/sudoers.d")
    for ruta in "${rutas[@]}"; do
        if [[ -d "$ruta" ]]; then
            echo "[OK]   Directorio presente: $ruta"
        elif [[ -f "$ruta" && -s "$ruta" ]]; then
            echo "[OK]   Archivo regular no vacío: $ruta"
        else
            echo "[FAIL] Recurso ausente o vacío: $ruta" >&2
            FALLOS=$((FALLOS + 1))
        fi
    done
}

case "$MODO" in
    services)
        revisar_servicios
        ;;
    paths)
        revisar_rutas
        ;;
    all)
        revisar_servicios
        revisar_rutas
        ;;
    *)
        echo "Modo desconocido: '$MODO'. $USO" >&2
        exit 2
        ;;
esac

if [[ "$FALLOS" -eq 0 ]]; then
    echo "Auditoría completada sin incidencias."
    exit 0
else
    echo "Auditoría finalizada con $FALLOS error(es)." >&2
    exit 1
fi
```

Verificación de permisos, sintaxis y ejecución:

```bash
sudo chmod 755 /usr/local/bin/ex200_healthcheck.sh
bash -n /usr/local/bin/ex200_healthcheck.sh
/usr/local/bin/ex200_healthcheck.sh all crond
echo "Código de salida: $?"
```

Salida esperada:
```text
[OK]   Servicio sshd            activo
[OK]   Servicio chronyd         activo
[OK]   Servicio tuned           activo
[OK]   Servicio firewalld       activo
[OK]   Servicio crond           activo
[OK]   Archivo regular no vacío: /etc/chrony.conf
[OK]   Directorio presente: /etc/yum.repos.d
[OK]   Directorio presente: /etc/sudoers.d
Auditoría completada sin incidencias.
Código de salida: 0
```

---

## 3. Repositorios DNF, AppStreams, RPM y `createrepo_c`

### Separación BaseOS / AppStream y resolución con `libsolv`

En RHEL 9, la base mínima del sistema operativo (kernel, `glibc`, `systemd`, `selinux-policy`, `NetworkManager`) se publica en **`BaseOS`**, garantizando estabilidad ABI/API durante todo el ciclo de vida de la versión mayor. En paralelo, **`AppStream`** aloja aplicaciones de usuario, servidores de aplicaciones y **módulos** (*streams*), permitiendo que el mismo repositorio ofrezca distintas generaciones de lenguajes o motores de bases de datos (por ejemplo `nodejs:18` vs `nodejs:20`, `postgresql:15` vs `postgresql:16`) sin romper librerías del sistema base.

Cuando ejecutas `dnf install`, el motor descarga o lee la caché local de metadatos (`repomd.xml`, `primary.xml.zst`, `modules.yaml` ubicados en `/var/cache/dnf`), construye un problema SAT en **`libsolv`**, verifica firmas criptográficas GPG si `gpgcheck=1` y transfiere la lista exacta de transacciones a **`librpm`**, que aplica las operaciones de forma atómica registrando cada transacción en `/var/lib/dnf/history.sqlite`.

| Herramienta / Subcomando | Capa | Función técnica exacta | Ejemplo operativo |
| :--- | :--- | :--- | :--- |
| **`dnf config-manager`** | DNF | Habilita, deshabilita o crea archivos `.repo` desde CLI | `dnf config-manager --add-repo http://repo.lab/BaseOS` |
| **`dnf module list/enable`** | AppStream | Lista *streams* (`[d]` default, `[e]` enabled, `[i]` installed) y fija versión mayor | `dnf module enable -y postgresql:15` |
| **`dnf history info/undo`** | DNF | Audita paquetes modificados en un ID de transacción y revierte cambios | `dnf history undo 18 -y` |
| **`rpm -qf / -ql / -qc`** | RPM DB | Consulta qué paquete posee un archivo, qué archivos instala o sus configs | `rpm -qf $(command -v chronyc)` |
| **`rpm -V <pkg>`** | RPM DB | Compara tamaño (`S`), modo (`M`), digest SHA-256 (`5`), usuario (`U`), grupo (`G`), mtime (`T`) | `rpm -V chrony` |
| **`createrepo_c`** | Metadatos | Genera directorio `repodata/` con índices XML/SQLite para directorios de `.rpm` | `createrepo_c --update /srv/repo/custom` |

### Configuración completa de repositorios locales, módulos y auditoría RPM

```bash
# 1. Montaje persistente de ISO local RHEL 9 / Rocky 9 para entornos desconectados
sudo mkdir -p /mnt/rhel9-iso
echo "/dev/sr0 /mnt/rhel9-iso iso9660 defaults,ro 0 0" | sudo tee -a /etc/fstab
sudo mount -a

# 2. Definición manual de repositorios BaseOS y AppStream
cat << 'EOF' | sudo tee /etc/yum.repos.d/local-rhel9.repo
[local-BaseOS]
name=RHEL 9 Local BaseOS
baseurl=file:///mnt/rhel9-iso/BaseOS
enabled=1
gpgcheck=1
gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-redhat-release

[local-AppStream]
name=RHEL 9 Local AppStream
baseurl=file:///mnt/rhel9-iso/AppStream
enabled=1
gpgcheck=1
gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-redhat-release
EOF

# 3. Validación de caché y repositorio personalizado con createrepo_c
sudo dnf clean all && sudo dnf makecache
sudo dnf repolist -v | grep -E "Repo-id|Repo-pkgs"

sudo dnf install -y createrepo_c
sudo mkdir -p /srv/custom-rpms
sudo createrepo_c /srv/custom-rpms

# 4. Gestión de AppStream e inspección RPM
dnf module list nodejs
sudo dnf module enable -y nodejs:20
sudo dnf install -y @nodejs:20/common
rpm -qi nodejs
rpm -V chrony || echo "Se detectaron cambios respecto al paquete original"
```

---

## 4. Sincronización Horaria con Chrony y Ajuste de Kernel con Tuned

### Mecánica de `chronyd`: *slew* vs *step* y diagnóstico con `chronyc`

El reloj de sistema Linux avanza mediante interrupciones de temporizador de CPU, cuya frecuencia oscila ligeramente por temperatura o virtualización. **`chronyd`** mide esa deriva respecto a servidores NTP externos o internos y ajusta suavemente la velocidad del reloj (*slewing*) acelerándolo o frenándolo en microsegundos por segundo. Solo realiza un salto brusco (*stepping*) al arranque si está configurada la directiva **`makestep 1.0 3`** (corrige mediante salto cualquier desviación superior a `1.0` segundo durante las primeras `3` actualizaciones).

Al editar `/etc/chrony.conf`, cada fuente `server` o `pool` debe incluir **`iburst`**, instruyendo a Chrony a enviar una ráfaga inicial de 4 a 8 consultas separadas por 2 segundos al iniciar el servicio, logrando sincronización estable en menos de 10 segundos.

### Perfiles `tuned` y verificación en vivo

El demonio **`tuned`** aplica perfiles almacenados en `/usr/lib/tuned/` (o personalizados en `/etc/tuned/`). Cada perfil define parámetros de kernel (`sysctl`), energía de disco/PCIe, `transparent_hugepages` y governor de CPU.

```bash
# 1. Configurar zona horaria y sincronización NTP con servidor corporativo
sudo timedatectl set-timezone America/Mexico_City
sudo sed -i -E 's/^(pool|server) /#\1 /' /etc/chrony.conf
echo "server 172.25.250.254 iburst" | sudo tee -a /etc/chrony.conf

sudo systemctl enable --now chronyd
sudo systemctl restart chronyd

# 2. Verificar fuentes NTP y deriva con chronyc
chronyc sources -v
chronyc tracking

# 3. Inspeccionar y aplicar perfil Tuned recomendado
sudo systemctl enable --now tuned
tuned-adm recommend
sudo tuned-adm profile virtual-guest
tuned-adm active
tuned-adm verify
```

Salida de verificación típica de `chronyc tracking` y `tuned-adm`:
```text
Reference ID    : AC19FAFE (172.25.250.254)
Stratum         : 3
Ref time (UTC)  : Tue Dec 08 19:15:42 2026
System time     : 0.000142810 seconds fast of NTP time
Last offset     : +0.000084112 seconds
RMS offset      : 0.000210445 seconds
Frequency       : 14.312 ppm slow
Leap status     : Normal

Current active profile: virtual-guest
Verification succeeded, current system settings match the preset profile.
```

---

## 5. Seguridad de Cuentas (`chage`, `sudoers.d`) y Virtualización KVM

### Anatomía de `/etc/shadow` y control mediante `chage`

En Linux, `/etc/shadow` almacena nueve campos separados por dos puntos (`:`). Los campos `3` al `8` controlan el ciclo de vida de la credencial y son evaluados por `pam_unix.so` en cada autenticación:

- Campo 3: días desde el 1 de enero de 1970 del último cambio de contraseña (`chage -d`).
- Campo 4: días mínimos entre cambios (`chage -m`).
- Campo 5: días máximos de vigencia (`chage -M`).
- Campo 6: días de advertencia previa (`chage -W`).
- Campo 7: días de inactividad permitidos tras expirar antes de bloquear (`chage -I`).
- Campo 8: fecha absoluta de expiración de la cuenta en días desde Epoch (`chage -E`).

| Objetivo de seguridad | Comando recomendado | Impacto real en el sistema |
| :--- | :--- | :--- |
| Forzar cambio de clave en primer login | `chage -d 0 usuario` | Fija el campo 3 de `/etc/shadow` a `0`; PAM obliga a cambiarla al entrar |
| Rotación trimestral con aviso de 7 días | `chage -M 90 -m 7 -W 7 usuario` | Evita cambios repetidos en la misma semana y exige renovación a los 90 días |
| Caducar cuenta de contratista | `chage -E 2027-03-31 contratista` | El sistema rechaza toda autenticación (incluida clave SSH) pasada la fecha |
| Bloqueo inmediato integral | `usermod -L usuario && chage -E 0 usuario` | Bloquea tanto contraseña (`!`) como acceso por clave pública SSH |
| Cuenta sin shell interactivo | `usermod -s /sbin/nologin svc_sftp` | Impide abrir TTY/Bash mostrando mensaje cortés si intenta login interactivo |
| Delegación granular `sudo` | `visudo -f /etc/sudoers.d/auditores` | Valida sintaxis antes de guardar; evita dejar el sistema sin `sudo` funcional |

### Administración de invitados KVM con `libvirt` y `virsh`

En servidores físicos RHEL 9 configurados como hipervisores (generalmente bajo perfil `tuned-adm profile virtual-host`), la pila **KVM** ejecuta cada máquina virtual como un proceso QEMU acelerado por el módulo de kernel `kvm_intel` o `kvm_amd` y aislado por **sVirt** (etiquetas SELinux `svirt_t` / `svirt_image_t`).

```bash
# 1. Políticas de cuentas y sudoers modular
sudo useradd -m -G wheel -s /bin/bash operadora
sudo chage -M 90 -m 5 -W 10 -I 3 -E 2027-12-31 operadora
sudo chage -l operadora

# Permitir al grupo 'audit' ejecutar únicamente journalctl y rpm -V sin contraseña
cat << 'EOF' | sudo tee /etc/sudoers.d/audit
%audit ALL=(root) NOPASSWD: /usr/bin/journalctl, /usr/bin/rpm -V *
EOF
sudo chmod 0440 /etc/sudoers.d/audit
sudo visudo -c

# 2. Verificación e inicio automático de VMs en hipervisor KVM
virsh list --all
virsh autostart db-prod01
virsh dominfo db-prod01 | grep -E "State|CPU|Max memory|Autostart"
```

---

## 6. Caso Clínico Resuelto: Preparación y Endurecimiento Post-Despliegue de un Nodo RHEL 9

**Escenario:** Acabas de aprovisionar el servidor `app-node03.corp.local` en una red corporativa aislada sin salida directa a Internet. El equipo de auditoría reporta cuatro incumplimientos tras el despliegue inicial:
1. `dnf install nginx` falla por falta de repositorios válidos; los medios de instalación están disponibles vía HTTP interno en `http://10.20.0.5/rhel9/`.
2. El reloj del servidor presenta 4 minutos de adelanto frente al controlador Kerberos/IdM (`10.20.0.2`), provocando rechazos de tickets.
3. El servidor corre sobre KVM, pero tiene activo el perfil `powersave` heredado de una plantilla genérica, degradando la latencia de disco.
4. La cuenta `deploy_bot` tiene contraseña sin expiración, shell `/bin/bash` innecesario y permisos `ALL` en `/etc/sudoers` sin validación. Además, se requiere un script `/usr/local/bin/check_app_env.sh` ejecutado por monitoreo que devuelva `exit 0` solo si `chronyd` está sincronizado y `nginx` está activo.

**Resolución paso a paso:**

```bash
# Paso 1: Configurar repositorios BaseOS y AppStream apuntando al espejo interno HTTP
sudo rm -f /etc/yum.repos.d/*.repo
cat << 'EOF' | sudo tee /etc/yum.repos.d/corp-rhel9.repo
[corp-BaseOS]
name=Corporativo RHEL 9 BaseOS
baseurl=http://10.20.0.5/rhel9/BaseOS
enabled=1
gpgcheck=0

[corp-AppStream]
name=Corporativo RHEL 9 AppStream
baseurl=http://10.20.0.5/rhel9/AppStream
enabled=1
gpgcheck=0
EOF

sudo dnf clean all && sudo dnf install -y nginx chrony tuned
sudo systemctl enable --now nginx

# Paso 2: Corregir desfase horario inmediato y disciplinar con Chrony hacia 10.20.0.2
sudo sed -i -E 's/^(pool|server) /#\1 /' /etc/chrony.conf
echo "server 10.20.0.2 iburst" | sudo tee -a /etc/chrony.conf
sudo systemctl enable --now chronyd
sudo systemctl restart chronyd
sudo chronyc makestep
chronyc sources -v

# Paso 3: Cambiar perfil Tuned de powersave a virtual-guest
sudo systemctl enable --now tuned
sudo tuned-adm profile virtual-guest
tuned-adm verify

# Paso 4: Endurecer cuenta deploy_bot y reemplazar sudo excesivo
sudo usermod -s /sbin/nologin deploy_bot
sudo chage -M 60 -W 7 -I 5 deploy_bot
echo "deploy_bot ALL=(root) NOPASSWD: /usr/bin/systemctl reload nginx" | sudo tee /etc/sudoers.d/deploy_bot
sudo chmod 0440 /etc/sudoers.d/deploy_bot
sudo visudo -c

# Paso 5: Crear script de monitoreo con exit codes estrictos
cat << 'EOF' | sudo tee /usr/local/bin/check_app_env.sh
#!/bin/bash
set -uo pipefail

for svc in chronyd nginx tuned; do
    if ! systemctl is-active --quiet "$svc"; then
        echo "[CRIT] Servicio detenido: $svc" >&2
        exit 1
    fi
done

if ! chronyc tracking | grep -q "Leap status     : Normal"; then
    echo "[WARN] Chrony aún no alcanza estado Normal" >&2
    exit 1
fi

echo "[OK] Nodo sincronizado y servicios operativos."
exit 0
EOF

sudo chmod 755 /usr/local/bin/check_app_env.sh
/usr/local/bin/check_app_env.sh && echo "EXIT=$?"
```

---

## Errores comunes y troubleshooting en producción

- **Error `Unable to find a match` o `Error: There are no enabled repositories` en DNF:** Revisa que el archivo termine exactamente en `.repo` dentro de `/etc/yum.repos.d/`, que no tenga espacios en el `[ID]` y ejecuta `dnf repolist --all` seguido de `curl -I <baseurl>/repodata/repomd.xml` para descartar firewall o fallos HTTP/ruta `file:///`.
- **Chrony muestra `506 Cannot talk to daemon` o fuentes con símbolo `?`:** Confirma que `chronyd` está corriendo (`systemctl status chronyd`), que no exista otro demonio NTP compitiendo (`ntpd` o `systemd-timesyncd` en otros sistemas) y que el tráfico **UDP 123** saliente no esté bloqueado en el firewall perimetral.
- **Script Bash funciona en terminal interactiva pero falla en `cron`:** El entorno de `cron` posee un `$PATH` mínimo (`/usr/bin:/bin`). Usa rutas absolutas en tus scripts (`/usr/sbin/chronyc`, `/usr/bin/systemctl`) o declara explícitamente `PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin` al inicio del script.
- **`sudo` arroja `parse error in /etc/sudoers.d/...` y bloquea elevación de privilegios:** Nunca edites archivos `sudoers` con redirecciones ciegas sin pasar por `visudo -c` o `visudo -f`. Si ya rompiste la sintaxis, accede como `root` directo (o consola de recuperación) y corrige permisos (`chmod 0440`) o sintaxis antes de cerrar tu sesión actual.
- **Perfil `tuned` vuelve a estado anterior o `tuned-adm verify` falla tras editar `/etc/sysctl.conf` manualmente:** Si otro archivo en `/etc/sysctl.d/` sobrescribe la misma clave que gestiona `tuned`, se produce una colisión de precedencia; consolida los ajustes personalizados creando un subperfil propio en `/etc/tuned/mi-perfil/tuned.conf` heredando de `include=virtual-guest`.

---

## Checklist de dominio y verificación rápida

- [ ] **Bash EX200:** Escribo scripts con `#!/bin/bash`, permisos `755`, validación de argumentos (`$#`, `"$@"`), condicionales `[[ ... ]]`, `case`, bucles `for`/`while`, y salida determinista (`exit 0/1`, `$?`).
- [ ] **DNF y RPM:** Configuro repositorios `BaseOS`/`AppStream` y locales `file:///` + `createrepo_c`, gestiono módulos (`dnf module enable/install/reset`), revierto cambios con `dnf history undo` y audito paquetes con `rpm -qf/-ql/-qc/-V`.
- [ ] **Chrony y Tuned:** Configuro zona horaria (`timedatectl`), servidores NTP con `iburst` en `/etc/chrony.conf`, valido selección activa `^*` con `chronyc sources -v` y aplico/verifico perfiles con `tuned-adm`.
- [ ] **Seguridad y KVM:** Aplico políticas `chage` (`-M`, `-m`, `-W`, `-I`, `-E`, `-d 0`), asigno `/sbin/nologin` a cuentas no interactivas, delego privilegios con `visudo -f` (`0440`) y opero máquinas virtuales KVM mediante `virsh`.
