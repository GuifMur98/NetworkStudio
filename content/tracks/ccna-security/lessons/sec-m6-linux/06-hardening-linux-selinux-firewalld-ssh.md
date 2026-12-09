---
title: "Hardening de Servidores Linux Enterprise: SSH Ed25519, firewalld y SELinux"
order: 6
duration: 45
objectives:
  - "Endurecer el demonio OpenSSH deshabilitando root login y autenticación por contraseña usando claves Ed25519."
  - "Gestionar zonas y rich-rules en firewalld con persistencia permanente en servidor Linux."
  - "Comprender cómo SELinux (Enforcing/Permissive y contextos) contiene servicios comprometidos."
examTopics: ["SEC-6.1", "SEC-6.2"]
lab: "sec-19-linux-firewalld"
quiz:
  - q: "¿Qué combinación en /etc/ssh/sshd_config impide accesos por contraseña directa de root forzando clave pública?"
    options:
      - "PermitRootLogin no y PasswordAuthentication no (tras validar PubkeyAuthentication yes)"
      - "PermitEmptyPasswords yes"
      - "X11Forwarding yes"
      - "Protocol 1"
    answer: 0
    explain: "Antes de desactivar PasswordAuthentication debes probar que tu clave pública (~/.ssh/authorized_keys) inicia sesión correctamente."
  - q: "En firewalld, ¿por qué una regla añadida con '--permanent' no aplica inmediatamente hasta ejecutar '--reload'?"
    options:
      - "Porque firewalld separa la configuración en tiempo de ejecución (runtime) de la configuración permanente en XML"
      - "Porque requiere reiniciar el kernel"
      - "Porque solo funciona con iptables legacy"
      - "Porque firewalld guarda en SQLite"
    answer: 0
    explain: "Usa '--permanent' + 'firewall-cmd --reload' (o aplica también en runtime sin --permanent y luego --runtime-to-permanent)."
  - q: "¿Qué modo de SELinux bloquea acciones fuera de contexto generando registros AVC en audit.log, frente al modo que solo registra sin bloquear?"
    options:
      - "Enforcing bloquea y registra; Permissive solo registra avisos sin bloquear"
      - "Disabled bloquea todo"
      - "Permissive cierra SSH"
      - "Enforcing desactiva el firewall"
    answer: 0
    explain: "Durante diagnóstico puedes revisar audit.log o probar temporalmente Permissive, corrigiendo luego contextos con restorecon/semanage en vez de deshabilitar SELinux."
  - q: "¿Qué comando de firewalld permite habilitar el servicio HTTPS únicamente para una subred de gestión específica?"
    options:
      - "firewall-cmd --add-rich-rule='rule family=ipv4 source address=10.10.99.0/24 service name=https accept' --permanent"
      - "chmod 777 /etc/firewalld"
      - "sysctl -w net.ipv4.ip_forward=0"
      - "ss -tulpn"
    answer: 0
    explain: "Las rich rules de firewalld ofrecen filtrado granular por IP origen, puerto, rate-limit y logging."
---
## Para qué sirve este tema

En cualquier infraestructura segura de red, los servidores bastión, colectores Syslog, servidores FreeRADIUS, DNS internos y portales web corren sobre **GNU/Linux**. Un servidor Linux desplegado con configuración de fábrica —SSH permitiendo acceso root por contraseña, firewall local apagado y SELinux deshabilitado— convierte la segmentación perimetral en una cáscara vacía si un atacante alcanza ese segmento. Aplicar defensa en profundidad sobre el sistema operativo combina tres pilares: **OpenSSH endurecido con Ed25519**, **firewalld** con zonas y *rich rules*, y **SELinux** en modo *Enforcing*.

## Defensa en tres capas en Linux Enterprise

| Capa de seguridad | Tecnología | Qué protege | Comando principal de verificación |
| :--- | :--- | :--- | :--- |
| **Acceso remoto** | OpenSSH (`sshd`) + claves Ed25519 | Evita fuerza bruta de contraseñas y escalada directa a `root` | `sudo sshd -T \| grep -E "permitroot\|passwordauth"` |
| **Firewall de host** | `firewalld` (sobre `nftables`) | Limita puertos expuestos y restringe gestión por IP origen | `sudo firewall-cmd --list-all` |
| **Control de acceso obligatorio (MAC)** | SELinux (`Enforcing`) | Contiene un proceso comprometido (ej. Nginx) impidiendo leer rutas fuera de su contexto | `getenforce`, `ls -Z`, `ausearch -m avc` |

A diferencia del control discrecional clásico (**DAC**, permisos Unix `chmod`/`chown`), donde un proceso ejecutado como `root` o con permisos heredados puede leer cualquier archivo permitido al usuario, **SELinux (MAC)** etiqueta cada proceso y cada archivo con un **contexto de seguridad** (`usuario:rol:tipo:nivel`). Por ejemplo, aunque `/etc/shadow` tuviera permisos erróneos de lectura, un demonio `httpd_t` solo puede leer archivos etiquetados como `httpd_sys_content_t` y nunca archivos `shadow_t` o `ssh_home_t`.

## Endurecimiento de OpenSSH con Ed25519 y validación segura

Las claves **Ed25519** ofrecen mayor seguridad criptográfica por bit, firmas deterministas más rápidas y claves mucho más compactas que RSA-2048. Antes de desactivar el acceso por contraseña, genera el par de llaves, copia la clave pública al servidor y **verifica en una segunda terminal que entras sin contraseña**.

```bash
# En la estación del administrador: generar par Ed25519 y desplegar clave pública
ssh-keygen -t ed25519 -C "noc-admin@networkstudio"
ssh-copy-id -i ~/.ssh/id_ed25519.pub opsadmin@10.10.99.20

# En el servidor: crear archivo drop-in de hardening
sudo tee /etc/ssh/sshd_config.d/99-hardening.conf << 'EOF'
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
AllowGroups wheel sshusers
MaxAuthTries 3
LoginGraceTime 30
X11Forwarding no
ClientAliveInterval 300
ClientAliveCountMax 2
EOF

# Validar sintaxis antes de recargar el demonio para evitar cortes
sudo sshd -t && sudo systemctl reload sshd
```

Recuerda que `sshd` exige permisos estrictos en el directorio del usuario (`chmod 700 ~/.ssh` y `chmod 600 ~/.ssh/authorized_keys`): si otro usuario tiene permiso de escritura sobre esa ruta, OpenSSH ignora silenciosamente la clave pública por política `StrictModes`.

## Firewall local con `firewalld` y contención SELinux

`firewalld` mantiene dos estados independientes: **runtime** (activo en memoria ahora mismo, se pierde al reiniciar) y **permanent** (almacenado en `/etc/firewalld/zones/*.xml`, no surte efecto hasta recargar). Si aplicas una regla únicamente con `--permanent`, no bloqueará ni permitirá tráfico hasta ejecutar `--reload`.

```bash
# 1. Revisar zonas activas y cambiar la interfaz a una zona apropiada
sudo firewall-cmd --get-active-zones
sudo firewall-cmd --zone=public --list-all

# 2. Restringir SSH exclusivamente a la subred de administración OOB y quitar servicio global
sudo firewall-cmd --permanent --zone=public --remove-service=ssh
sudo firewall-cmd --permanent --zone=public \
  --add-rich-rule='rule family="ipv4" source address="10.10.99.0/24" service name="ssh" log prefix="SSH_ADMIN: " level="info" accept'

# 3. Permitir HTTPS para portal de gestión y recargar configuración en caliente
sudo firewall-cmd --permanent --zone=public --add-service=https
sudo firewall-cmd --reload

# 4. Auditar puertos reales escuchando junto con reglas activas
sudo firewall-cmd --list-all
ss -tulnp
```

En una prueba controlada desde una IP fuera de `10.10.99.0/24`, el puerto TCP 22 dejará de responder mientras TCP 443 permanecerá accesible.

### Operación y diagnóstico de SELinux sin deshabilitarlo

SELinux opera en tres modos: **`Enforcing`** (aplica la política y bloquea accesos no autorizados registrando eventos AVC), **`Permissive`** (solo registra alertas AVC sin bloquear; útil únicamente para diagnóstico breve) y **`Disabled`** (desactivado).

Cuando despliegas un sitio web en una ruta no estándar como `/srv/webapp` o mueves archivos desde `/root` (etiquetados `admin_home_t`) hacia `/var/www/html`, Apache/Nginx recibirá un `Permission Denied` aunque `chmod` sea correcto. En lugar de desactivar SELinux (`setenforce 0`), se corrige el contexto de archivo y los booleanos del servicio:

```bash
# Consultar modo actual y contextos de archivos
getenforce
ls -Z /var/www/html

# Etiquetar ruta personalizada como contenido web y restaurar etiquetas
sudo semanage fcontext -a -t httpd_sys_content_t "/srv/webapp(/.*)?"
sudo restorecon -Rv /srv/webapp

# Permitir que Nginx actúe como proxy inverso hacia backend local si es necesario
sudo setsebool -P httpd_can_network_connect 1

# Inspeccionar denegaciones AVC recientes en el log de auditoría
sudo ausearch -m avc -ts recent
```

## Errores comunes

- **Aplicar `PasswordAuthentication no` sin haber probado antes la clave Ed25519 en una sesión nueva:** si `authorized_keys` tiene permisos `644`/`777` o el usuario no está en `AllowGroups`, quedarás bloqueado fuera del servidor.
- **Ejecutar `firewall-cmd --permanent --remove-service=ssh` sin añadir primero la *rich rule* de administración y recargar:** al ejecutar `--reload`, cerrarás tu propia conexión SSH administrativa si no proviene de la subred autorizada.
- **Usar `mv` en lugar de `cp` para llevar archivos a `/var/www/html`:** `mv` conserva el contexto SELinux de origen (`user_home_t`), provocando bloqueos del servidor web hasta ejecutar `restorecon -Rv`.
- **Deshabilitar SELinux de forma permanente (`SELINUX=disabled`) ante cualquier error de permisos:** elimina la última línea de contención frente a exploits en servicios expuestos a red.

## Checklist antes de avanzar

- [ ] Generar claves Ed25519, verificar permisos `700`/`600` y validar sintaxis con `sshd -t`.
- [ ] Diferenciar reglas `runtime` frente a `--permanent` + `--reload` en `firewalld`.
- [ ] Escribir *rich rules* restringidas por subred origen y auditar sockets con `ss -tulnp`.
- [ ] Diagnosticar denegaciones SELinux mediante `ausearch -m avc` y corregir etiquetas con `semanage`/`restorecon`.
