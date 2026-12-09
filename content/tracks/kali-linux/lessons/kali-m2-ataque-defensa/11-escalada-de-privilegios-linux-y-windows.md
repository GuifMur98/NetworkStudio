---
title: "Escalada de Privilegios en Linux y Windows: Enumeración, Vectores y Remediación"
order: 11
duration: 50
objectives:
  - "Ejecutar enumeración sistemática post-acceso en Linux y Windows combinando comprobaciones manuales y herramientas automatizadas (**LinPEAS** / **WinPEAS**)."
  - "Identificar malas configuraciones críticas en Linux: binarios **SUID**, reglas permisivas en `sudo -l` (GTFOBins), **Capabilities**, tareas `cron` escribibles y *PATH hijacking*."
  - "Detectar vectores clásicos en Windows (*Unquoted Service Paths*, permisos débiles de servicio y `SeImpersonatePrivilege`) aplicando controles de mínimo privilegio."
examTopics: ["OSCP Linux PrivEsc", "OSCP Win PrivEsc"]
lab: "kali-11-explotacion-reverse-shell-y-postexplotacion"
quiz:
  - q: "¿Qué busca exactamente el comando `find / -perm -4000 -type f 2>/dev/null` durante una auditoría en Linux?"
    options:
      - "Archivos modificados en las últimas 4 horas por el usuario actual."
      - "Directorios compartidos por NFS con permisos de escritura anónimos."
      - "Ficheros regulares que tienen activado el bit especial **SUID**, ejecutándose con el EUID de su propietario (frecuentemente `root`)."
      - "Procesos en memoria que superan los 4000 MB de uso de RAM."
    answer: 2
    explain: "El permiso octal `4000` representa el bit Set-User-ID (SUID); combinado con `-type f` lista ejecutables que elevan temporalmente su identidad efectiva."
  - q: "Si `getcap -r / 2>/dev/null` muestra `/usr/bin/python3 = cap_setuid+ep`, ¿por qué representa un hallazgo crítico?"
    options:
      - "Porque ese binario puede cambiar su identificador efectivo de usuario (`os.setuid(0)`) y obtener contexto `root` sin tener el bit SUID tradicional."
      - "Porque impide que el servicio SSH arranque tras un reinicio."
      - "Porque expone las claves privadas TLS en el puerto 443."
      - "Porque desactiva el cortafuegos `nftables` automáticamente."
    answer: 0
    explain: "Las *Linux Capabilities* dividen los privilegios de `root` en unidades granulares; `cap_setuid+ep` sobre un intérprete permite escalar a UID 0."
  - q: "¿Cuándo resulta explotable una ruta de servicio sin comillas (*Unquoted Service Path*) en Windows?"
    options:
      - "Siempre que el nombre del equipo tenga más de ocho caracteres."
      - "Únicamente cuando el servicio está configurado con cuenta `LocalGuest`."
      - "Solo si Windows Defender está deshabilitado en el registro."
      - "Cuando la ruta contiene espacios en blanco sin comillas dobles y un usuario sin privilegios tiene permisos de escritura en uno de los directorios intermedios previos."
    answer: 3
    explain: "Windows intenta resolver rutas con espacios buscando ejecutables por segmento; la vulnerabilidad solo es viable si el usuario puede escribir en una carpeta previa."
  - q: "¿Qué privilegio de token observado con `whoami /priv` en una cuenta de servicio Windows (`IIS APPPOOL` o `MSSQL`) habilita ataques de *Token Impersonation*?"
    options:
      - "`SeChangeNotifyPrivilege`"
      - "`SeImpersonatePrivilege`"
      - "`SeTimeZonePrivilege`"
      - "`SeShutdownPrivilege`"
    answer: 1
    explain: "`SeImpersonatePrivilege` permite a un servicio suplantar tokens de seguridad de cuentas privilegiadas (como `NT AUTHORITY\\SYSTEM`) que se autentiquen ante él."
---
## Para qué sirve este tema

Obtener acceso inicial como usuario estándar o cuenta de servicio (`www-data`, `svc_web`) es apenas la mitad de una auditoría profesional. Para evaluar el impacto real de un incidente —y determinar si un atacante comprometería credenciales corporativas o servicios internos— el auditor analiza las rutas de **escalada de privilegios local** (*Privilege Escalation*). Dominar estos vectores en **Linux** y **Windows** permite a los equipos defensivos aplicar el principio de mínimo privilegio antes de sufrir un compromiso.

## Enumeración sistemática: comprobación manual vs LinPEAS / WinPEAS

Un error frecuente tras obtener acceso consiste en ejecutar scripts automatizados sin comprender el estado básico del sistema. Una metodología sólida comienza con enumeración manual breve (identidad, kernel, red interna, procesos y permisos) y complementa el cribado mediante **LinPEAS** (Linux) o **WinPEAS** (Windows).

```bash
# Enumeración manual base en Linux
id; whoami; hostname
uname -a; cat /etc/os-release
sudo -l
ss -tulnp; ps auxww
find / -perm -4000 -type f 2>/dev/null
getcap -r / 2>/dev/null
cat /etc/crontab; ls -la /etc/cron*
```

**LinPEAS** y **WinPEAS** resaltan posibles vectores por código de colores, pero generan gran volumen de salida. El criterio profesional exige validar manualmente cada alerta para descartar falsos positivos (binarios SUID legítimos como `/usr/bin/passwd`) y enfocarse en desviaciones reales frente a la línea base segura.

## Vectores de escalada en Linux: SUID, Sudo, Capabilities, Cron y PATH

En sistemas Linux, casi todas las elevaciones hacia `root` derivan de permisos excesivos o automatizaciones administrativas descuidadas:

| Vector Linux | Comando de detección | Causa raíz de la falla | Contramedida Blue Team |
| :--- | :--- | :--- | :--- |
| **Binarios SUID/SGID** | `find / -perm -4000 -type f 2>/dev/null` | Ejecutable con bit `4000` innecesario o que invoca subshells | Retirar bit con `chmod u-s ARCHIVO` y auditar inventario |
| **Reglas `sudo -l` (GTFOBins)** | `sudo -l` | Permitir `NOPASSWD` sobre editores o intérpretes (`vim`, `less`, `find`) | Limitar comandos con rutas absolutas y etiqueta `NOEXEC` |
| **Linux Capabilities** | `getcap -r / 2>/dev/null` | Asignar `cap_setuid` o `cap_dac_read_search` a intérpretes | Eliminar capacidades sobrantes con `setcap -r BINARIO` |
| **Cronjobs escribibles** | `cat /etc/crontab` y `ls -la` | Script ejecutado por `root` editable por grupos o terceros | Fijar propietario `root:root` y permisos estrictos `700`/`750` |
| **PATH Hijacking** | Revisión de scripts SUID/`cron` | Invocar comandos relativos (`tar` en lugar de `/bin/tar`) | Usar rutas absolutas y `env_reset` / `secure_path` |

El catálogo **GTFOBins** documenta cómo binarios legítimos de Unix pueden ejecutar subprocesos o leer ficheros restringidos cuando disponen de permisos `sudo`, bit SUID o *capabilities*. Cuando un ejecutable con bit SUID pertenece a `root`, el kernel asigna temporalmente al proceso el identificador de usuario efectivo (**EUID = 0**) distinto al identificador real del usuario invocador (**RUID**). Si dicho binario invoca comandos externos sin ruta absoluta o permite abrir un intérprete interactivo, hereda ese EUID elevado. Para el **Blue Team**, autorizar un editor o paginador en `/etc/sudoers` sin `NOEXEC` equivale a otorgar acceso administrativo completo.

```bash
# Detección y remediación de binario SUID anómalo en laboratorio
ls -l /usr/local/bin/audit-suid
# -rwsr-xr-x 1 root root 16800 ... /usr/local/bin/audit-suid

# Remediación: eliminar el bit SUID y verificar modo final 755
sudo chmod u-s /usr/local/bin/audit-suid
stat -c "%a %n" /usr/local/bin/audit-suid
```

## Vectores de escalada en Windows: servicios y Token Impersonation

En **Windows**, el *Service Control Manager (SCM)* y el modelo de tokens de acceso concentran la mayoría de los hallazgos en auditorías OSCP:

| Vector Windows | Herramienta / Comando | Condición de explotabilidad | Remediación defensiva |
| :--- | :--- | :--- | :--- |
| **Unquoted Service Path** | `wmic service get name,pathname,startmode` | Ruta con espacios sin comillas y escritura en carpeta previa | Entrecomillar `ImagePath` en el Registro |
| **Permisos débiles de servicio** | `sc qc SERVICIO` + `icacls` | El usuario puede reemplazar el binario o alterar `binPath` | Restringir ACLs NTFS y del servicio a `Administrators`/`SYSTEM` |
| **Token Impersonation** | `whoami /priv` | Cuenta de servicio con `SeImpersonatePrivilege` o `SeAssignPrimaryTokenPrivilege` | Usar cuentas mínimas sin `SeImpersonate` cuando no sea indispensable |
| **Credenciales almacenadas** | `cmdkey /list`, `Unattend.xml` | Contraseñas en claro en scripts de provisión o Registro | Eliminar archivos tras despliegue y rotar claves con **LAPS** |

```text
# Enumeración rápida en consola Windows (cmd / PowerShell)
whoami /all
sc qc NombreServicio
icacls "C:\Program Files\Custom App\service.exe"
reg query HKLM\SYSTEM\CurrentControlSet\Services\NombreServicio /v ImagePath
```

El equipo **Blue Team** debe considerar que `SeImpersonatePrivilege` suele otorgarse por defecto a cuentas como `IIS APPPOOL` o `Network Service`. Por tanto, la defensa requiere mantener los parches de seguridad al día, aislar servicios web en cuentas dedicadas con mínimo privilegio y monitorizar mediante EDR procesos hijos anómalos lanzados desde cuentas de servicio.

## Errores comunes

- **Confiar en alertas automatizadas de LinPEAS/WinPEAS sin verificación manual:** muchos avisos señalan binarios estándar o rutas sin permisos de escritura efectivos.
- **Asumir que toda ruta sin comillas en Windows es explotable:** si no existe permiso de escritura en `C:\` o en la carpeta intermedia previa al espacio, no hay escalada posible.
- **Configurar `sudo` con comodines inseguros (`/bin/cat /var/log/*`) o sin rutas absolutas:** permite manipular argumentos o recorrer directorios con `../`.
- **Olvidar eliminar scripts temporales de enumeración (`/tmp/linpeas.sh`) al finalizar la auditoría autorizada.**

## Checklist antes de avanzar

- [ ] Ejecutar enumeración manual base (`id`, `uname -a`, `sudo -l`, `ss -tulnp`) antes de lanzar scripts automatizados.
- [ ] Localizar binarios SUID (`find / -perm -4000`) y *capabilities* (`getcap -r /`) comparando contra una línea base segura.
- [ ] Auditar tareas `cron` y variables `PATH` en busca de scripts editables o invocaciones relativas.
- [ ] Verificar en Windows privilegios de token (`whoami /priv`), `ImagePath` sin comillas y ACLs de servicios.
- [ ] Aplicar remediación (`chmod u-s`, `NOEXEC`, entrecomillado y ACLs restrictivas) validando el cierre.
