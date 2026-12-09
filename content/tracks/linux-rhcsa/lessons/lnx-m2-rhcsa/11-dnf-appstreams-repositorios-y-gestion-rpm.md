---
title: "Gestión de Software en RHEL 9: DNF, AppStreams, Repositorios Locales y RPM"
order: 11
duration: 45
objectives:
  - "Diferenciar la arquitectura de repositorios `BaseOS` y `AppStream` en RHEL 9 / Rocky Linux 9 y configurar archivos `.repo` locales o HTTP."
  - "Administrar flujos modulares (*streams* y *profiles*) mediante `dnf module list/enable/install` y revertir transacciones con `dnf history undo`."
  - "Consultar, verificar integridad criptográfica y auditar pertenencia de archivos con `rpm -qf`, `rpm -ql`, `rpm -V` y generar repositorios propios con `createrepo_c`."
examTopics: ["EX200 6.4", "EX200 6.5"]
lab: "lnx-15-dnf-rpm"
quiz:
  - q: "¿Cuál es la diferencia arquitectónica entre los repositorios `BaseOS` y `AppStream` en RHEL 9 / Rocky Linux 9?"
    options:
      - "`BaseOS` provee el kernel y los componentes mínimos del sistema operativo con ciclo de vida uniforme, mientras `AppStream` entrega aplicaciones de espacio de usuario, lenguajes y múltiples versiones modulares"
      - "`BaseOS` contiene únicamente paquetes gráficos Wayland y `AppStream` solo drivers de red"
      - "`AppStream` reemplaza completamente a RPM usando contenedores OCI"
      - "`BaseOS` solo funciona sin conexión y `AppStream` requiere licencia de Docker"
    answer: 0
    explain: "La separación BaseOS/AppStream permite estabilizar la base del sistema operativo mientras se actualizan o coexisten distintas versiones de runtimes como Python, Node.js o PostgreSQL."
  - q: "En un archivo `/etc/yum.repos.d/local.repo`, ¿qué par de directivas son imprescindibles para que DNF apunte a una ISO montada en `/mnt/iso/BaseOS` sin exigir firma GPG si el laboratorio no dispone de clave?"
    options:
      - "`baseurl=file:///mnt/iso/BaseOS`, `enabled=1` y `gpgcheck=0`"
      - "`mirrorlist=/mnt/iso/BaseOS`, `active=true` y `skip_gpg=yes`"
      - "`url=http://mnt/iso`, `boot=1` y `selinux=0`"
      - "`path=/mnt/iso`, `repo=on` y `rpm_check=false`"
    answer: 0
    explain: "El esquema `file:///` indica ruta local (tres barras porque la tercera es la raíz `/`), `enabled=1` activa el repositorio y `gpgcheck=0` evita el rechazo si no se importó la llave GPG."
  - q: "¿Qué comando de bajo nivel RPM identifica a qué paquete pertenece el binario `/usr/sbin/ss`?"
    options:
      - "`rpm -qf /usr/sbin/ss`"
      - "`rpm -ql /usr/sbin/ss`"
      - "`rpm -Va /usr/sbin/ss`"
      - "`dnf history info ss`"
    answer: 0
    explain: "La opción `-q` (query) combinada con `-f` (file) realiza una búsqueda inversa en la base de datos `/var/lib/rpm` para devolver el paquete propietario."
  - q: "Tras instalar un grupo de paquetes que introdujo un conflicto inesperado en producción, ¿qué comando revierte limpiamente la transacción número `14` completa?"
    options:
      - "`dnf history undo 14`"
      - "`rpm -e --all 14`"
      - "`dnf clean all 14`"
      - "`yum repolist 14`"
    answer: 0
    explain: "`dnf history` registra cada operación con un ID incremental, permitiendo inspeccionar cambios con `info` y deshacer instalaciones o eliminaciones con `undo <ID>`."
---
## Para qué sirve este tema

En un entorno **RHEL 9 / Rocky Linux 9** recién instalado —y de forma sistemática al inicio del examen **RHCSA EX200**—, el sistema suele carecer de herramientas operativas o de acceso a Internet hacia los espejos públicos. Una de las primeras tareas evaluadas consiste en configurar correctamente los **repositorios de software** en `/etc/yum.repos.d/` apuntando a un servidor HTTP interno o a una imagen ISO montada localmente, para luego instalar paquetes, grupos o módulos específicos.

Además, como administrador Linux necesitas dominar tanto la capa de alto nivel (**DNF**, sucesor de YUM basado en `libsolv`) para resolver dependencias, habilitar *Application Streams* y revertir cambios defectuosos, como la capa de bajo nivel (**RPM**) para auditar qué paquete instaló un binario sospechoso, revisar archivos de configuración modificados y validar la integridad criptográfica del sistema.

## 1. Arquitectura `BaseOS` vs `AppStream` y Configuración de `/etc/yum.repos.d/*.repo`

Desde RHEL 8 y consolidado en **RHEL 9**, la distribución divide sus paquetes en dos repositorios fundamentales:

| Repositorio | Contenido principal | Ciclo de soporte y actualización |
| :--- | :--- | :--- |
| **`BaseOS`** | Kernel, `systemd`, `glibc`, `bash`, `NetworkManager`, utilidades POSIX núcleo | Versiones únicas y estables durante los 10 años de vida de la rama principal |
| **`AppStream`** | Servidores web, bases de datos (`postgresql`, `mariadb`), lenguajes (`nodejs`, `python`, `php`), contenedores y utilidades adicionales | Combina paquetes RPM tradicionales y **Módulos** (*streams*) con ciclos de vida independientes |

Todo archivo de configuración de repositorios debe residir en `/etc/yum.repos.d/` y terminar estrictamente con la extensión **`.repo`**. Cada sección comienza con un identificador único entre corchetes (`[mi-repo-id]`) sin espacios, seguido de directivas clave-valor.

```ini
# /etc/yum.repos.d/rhel9-local.repo
[rhel9-BaseOS]
name=RHEL 9 Local BaseOS
baseurl=http://repo.lab.example.com/rhel9/BaseOS
enabled=1
gpgcheck=1
gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-redhat-release

[rhel9-AppStream]
name=RHEL 9 Local AppStream
baseurl=http://repo.lab.example.com/rhel9/AppStream
enabled=1
gpgcheck=0
```

Si trabajas sin red montando una imagen ISO en `/mnt/cdrom` (no olvides persistir el montaje en `/etc/fstab` con tipo `iso9660` y opciones `defaults,ro`), utiliza el prefijo **`file:///mnt/cdrom/BaseOS`** (tres barras inclinadas: dos del esquema `file://` y una de la raíz `/`). Tras guardar el archivo `.repo`, limpia metadatos obsoletos y verifica que DNF reconozca los paquetes disponibles:

```bash
# Limpiar caché, regenerar metadatos y listar repositorios activos
sudo dnf clean all
sudo dnf makecache
sudo dnf repolist -v

# Buscar paquetes y averiguar qué paquete provee una utilidad específica
dnf search tcpdump
dnf provides "*/semanage"
```

## 2. Gestión Modular con AppStreams (`dnf module`) e Historial DNF

**AppStream** permite que un mismo repositorio ofrezca múltiples versiones mayores de un stack (por ejemplo, `nodejs:18` y `nodejs:20`, o `postgresql:15` y `postgresql:16`) sin colisionar entre sí. Un módulo se organiza en dos dimensiones:
- **Stream:** La versión mayor del software (solo un *stream* por módulo puede estar habilitado simultáneamente en el host).
- **Profile:** Conjunto predefinido de paquetes acorde al rol del servidor (por ejemplo `common`, `server`, `client`, `devel`).

| Operación modular / DNF | Comando exacto | Efecto en el sistema |
| :--- | :--- | :--- |
| Listar módulos disponibles | `dnf module list` / `dnf module list nodejs` | Muestra todos los módulos, *streams* (`[d]` default, `[e]` enabled, `[i]` installed) y perfiles |
| Inspeccionar un *stream* | `dnf module info postgresql:15` | Detalla paquetes incluidos en cada perfil y dependencias |
| Habilitar e instalar | `dnf module enable -y nodejs:20 && dnf module install -y nodejs:20/common` | Fija el *stream* activo e instala el perfil deseado (o en un paso: `dnf install @nodejs:20/common`) |
| Cambiar de *stream* | `dnf module reset nodejs && dnf module enable nodejs:18` | Reinicia la selección previa antes de migrar de versión mayor |
| Instalar grupos de software | `dnf group list` / `dnf group install "Server with GUI"` | Despliega colecciones completas de paquetes por función |
| Auditar y deshacer cambios | `dnf history` / `dnf history info 12` / `dnf history undo 12` | Consulta transacciones pasadas y revierte instalaciones o actualizaciones |

```bash
# Flujo típico de administración de módulos y reversión por historial
dnf module list postgresql
sudo dnf module enable -y postgresql:15
sudo dnf install -y @postgresql:15/server

# Instalar utilidades de red y verificar historial de transacciones
sudo dnf install -y tcpdump curl iproute
dnf history list
dnf history info last

# Si la última transacción causó problemas, revertirla por completo
sudo dnf history undo last -y
```

## 3. Inspección de Paquetes con `rpm` y Creación de Repositorios con `createrepo_c`

Mientras `dnf` resuelve dependencias desde repositorios, **`rpm`** consulta directamente la base de datos local (`/var/lib/rpm`) o instala archivos `.rpm` descargados en disco. En auditorías de seguridad y solución de incidentes, `rpm` responde preguntas críticas en segundos:

```bash
# 1. ¿Qué paquete instaló el binario 'ip' o 'curl'?
rpm -qf $(command -v ip)
rpm -qf /usr/bin/curl

# 2. Listar todos los archivos que pertenecen a un paquete o solo sus archivos de configuración
rpm -ql chrony
rpm -qc chrony

# 3. Ver metadatos completos (versión, arquitectura, repositorio de compilación, firma)
rpm -qi tcpdump

# 4. Verificar integridad (permisos, tamaño, checksum SHA-256, propietario, contexto)
rpm -V chrony
rpm -Va | grep "^..5"
```

Al ejecutar `rpm -V`, una salida vacía significa que **todos los archivos del paquete están íntegros**. Si un archivo fue alterado, aparecen 8 caracteres de estado (por ejemplo `S.5....T.  c /etc/chrony.conf`), donde `S` indica cambio de tamaño, `5` cambio de suma criptográfica (*digest*), `M` cambio de permisos/tipo, `T` cambio de fecha de modificación y la bandera `c` señala que se trata de un archivo de configuración (donde ciertas modificaciones administrativas son esperables).

### Publicar un repositorio personalizado con `createrepo_c`

Cuando descargas paquetes `.rpm` propios o de terceros en un directorio local (por ejemplo `/opt/custom_repo`), DNF no podrá leerlos hasta que generes el índice XML/SQLite en el subdirectorio `repodata/`. Para ello se utiliza **`createrepo_c`**:

```bash
# Instalar herramienta generadora de metadatos
sudo dnf install -y createrepo_c

# Copiar RPMs locales y generar metadatos repodata/
sudo mkdir -p /opt/custom_repo
sudo cp /tmp/*.rpm /opt/custom_repo/
sudo createrepo_c /opt/custom_repo

# Si sirves /opt/custom_repo por HTTP o localmente, registra el archivo .repo
cat << 'EOF' | sudo tee /etc/yum.repos.d/custom.repo
[custom-local]
name=Repositorio Local Personalizado
baseurl=file:///opt/custom_repo
enabled=1
gpgcheck=0
EOF

sudo dnf repolist
```

Cada vez que añadas o elimines archivos `.rpm` en `/opt/custom_repo`, vuelve a ejecutar `sudo createrepo_c --update /opt/custom_repo` y luego `sudo dnf clean expire-cache` en los clientes.

## Errores comunes

- **Nombrar archivos de repositorio sin extensión `.repo`:** Guardar `/etc/yum.repos.d/local.conf` o `local.txt` hace que DNF ignore completamente el archivo sin emitir errores visibles.
- **Usar dos barras en rutas locales (`file://mnt/repo`):** Omite la barra inicial de la ruta absoluta; en UNIX, una ruta local válida en `baseurl` siempre lleva tres barras (`file:///mnt/repo`).
- **Dejar `gpgcheck=1` sin especificar `gpgkey` ni importar la clave:** DNF descargará los paquetes y abortará al final de la instalación con `Public key for ... is not installed`.
- **Intentar cambiar de *stream* de AppStream sin `dnf module reset`:** DNF bloqueará la operación para proteger dependencias ya resueltas hasta que reinicies el estado del módulo.
- **Olvidar re-ejecutar `createrepo_c` tras agregar nuevos `.rpm`:** DNF seguirá viendo únicamente los metadatos antiguos almacenados en `repodata/`.

## Checklist antes de avanzar

- [ ] Distingo con claridad la función de `BaseOS` frente a `AppStream` en RHEL 9 / Rocky Linux 9.
- [ ] Creo y valido archivos `/etc/yum.repos.d/*.repo` apuntando a repositorios HTTP o rutas locales `file:///`.
- [ ] Listo, habilito, instalo y reinicio *streams* modulares con `dnf module` y revierto operaciones mediante `dnf history undo`.
- [ ] Audito paquetes y archivos con `rpm -qf`, `rpm -ql`, `rpm -qc`, `rpm -V` y genero índices de repositorios locales con `createrepo_c`.
