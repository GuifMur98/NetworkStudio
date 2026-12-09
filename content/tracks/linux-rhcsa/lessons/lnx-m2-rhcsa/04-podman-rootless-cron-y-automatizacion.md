---
title: "Contenedores Podman Rootless, Cron/Systemd Timers y Automatización NetOps"
order: 4
duration: 45
objectives:
  - "Ejecutar contenedores OCI seguros sin daemon privilegiado mediante Podman en modo rootless."
  - "Gestionar mapeo de puertos, volúmenes persistentes con `:Z` (SELinux) y generación de unidades `systemd`."
  - "Automatizar tareas periódicas con `crontab` / `systemd timers` y scripts de aprovisionamiento SSH hacia routers GNS3."
examTopics: ["RHCSA-4.1", "RHCSA-4.2"]
lab: "lnx-24-linux-ansible-ssh-cisco"
quiz:
  - q: "¿Qué ventaja de seguridad clave ofrece Podman frente a Docker clásico por defecto en Enterprise Linux?"
    options:
      - "Arquitectura daemonless que permite correr contenedores como usuario normal no privilegiado (rootless)"
      - "Solo ejecuta binarios Windows"
      - "No usa imágenes OCI ni Containerfiles"
      - "Requiere siempre UID 0 para todo contenedor"
    answer: 0
    explain: "Al prescindir de un daemon root central y correr en user namespaces, incluso si un contenedor es comprometido, el atacante solo obtiene privilegios mínimos del usuario sin acceso root al host."
  - q: "Al montar un directorio local como volumen en un contenedor Podman bajo SELinux activo, ¿qué sufijo re-etiqueta automáticamente el volumen como privado del contenedor?"
    options:
      - ":Z"
      - ":ro-only"
      - "--privileged"
      - "--net=none"
    answer: 0
    explain: "El modificador ':Z' asigna la etiqueta SELinux MCS única privada al contenedor (y ':z' la etiqueta compartible entre múltiples contenedores)."
  - q: "¿Qué significa la programación cron '15 2 * * 1-5 /usr/local/bin/backup.sh'?"
    options:
      - "Ejecuta el script a las 02:15 AM de lunes a viernes"
      - "Ejecuta cada 15 segundos los días 2"
      - "Ejecuta a las 15:02 los domingos"
      - "Ejecuta solo en enero"
    answer: 0
    explain: "Orden crontab: minuto(15) hora(2) día-mes(*) mes(*) día-semana(1-5 lunes-viernes)."
  - q: "Al ejecutar un servidor de automatización SSH/Python en Linux hacia routers Cisco, ¿qué opción SSH suele necesitarse cuando el router antiguo usa algoritmos legado como diffie-hellman-group14-sha1?"
    options:
      - "Ajustar KexAlgorithms / HostKeyAlgorithms explícitamente en ~/.ssh/config o usar Netmiko"
      - "Desactivar firewalld por completo"
      - "Formatear la flash del router"
      - "Cambiar la IP a IPv6 multicast"
    answer: 0
    explain: "OpenSSH moderno deshabilita algoritmos antiguos; declararlos únicamente para las subredes de lab en ~/.ssh/config mantiene la conectividad segura."
---
## Para qué sirve este tema

En operaciones modernas de infraestructura (**NetOps** y administración RHEL/Ubuntu), un servidor Linux no trabaja de forma aislada: ejecuta microservicios en **contenedores Podman rootless** (colectores syslog, portales web, APIs de monitoreo), programa respaldos y auditorías mediante **`cron`** o **`systemd timers`**, y automatiza cambios por SSH hacia routers y switches Cisco o equipos Linux remotos sin intervención manual.

## 1. Contenedores Podman Rootless y Volúmenes SELinux

A diferencia del modelo tradicional de Docker que depende de un demonio central (`dockerd`) ejecutándose como `root`, **Podman** utiliza una arquitectura **daemonless** basada en `fork/exec` directo y *user namespaces* (`/etc/subuid` y `/etc/subgid`). Un usuario estándar sin privilegios puede ejecutar contenedores OCI completamente aislados: si un atacante compromete el proceso dentro del contenedor, afuera sigue limitado a ese usuario no privilegiado.

| Aspecto | Docker clásico (`dockerd`) | Podman Rootless |
| :--- | :--- | :--- |
| **Demonio central** | Sí, requiere servicio `dockerd` activo como `root` | No (*daemonless*), cada contenedor es proceso hijo |
| **Privilegios por defecto** | Privilegiado (`UID 0` real en el demonio) | Sin privilegios (*user namespaces* del usuario) |
| **Puertos `< 1024`** | Permitidos directamente desde el demonio | Bloqueados por kernel (`-p 8080:80` recomendado) |
| **Etiquetado SELinux** | Requiere configuración adicional | Nativo mediante sufijos `:Z` (privado) y `:z` (compartido) |
| **Integración `systemd`** | Supervisado por `dockerd` | Nativa con unidades de usuario `--user` y Quadlet |

Al montar un directorio local con `-v`, recuerda que con **SELinux Enforcing** el proceso del contenedor (`container_t`) no podrá leer archivos etiquetados como `user_home_t`. El sufijo **`:Z`** reetiqueta automáticamente la ruta para uso exclusivo de ese contenedor (mientras `:z` permite compartirla entre varios contenedores). Además, como los usuarios sin `sudo` no pueden enlazar puertos menores a `1024` (`net.ipv4.ip_unprivileged_port_start=1024`), mapea siempre un puerto alto en el host como `-p 8080:80`:

```bash
# Ejecutar contenedor web rootless con volumen reetiquetado para SELinux
mkdir -p /home/admin/web_data
echo "NetOps Portal OK" > /home/admin/web_data/index.html

podman run -d --name web-lab \
  -p 8080:80 \
  -v /home/admin/web_data:/usr/share/nginx/html:Z \
  docker.io/library/nginx:alpine

podman ps
curl -s http://localhost:8080
```

## 2. Programación de Tareas: `crontab` vs `systemd timers`

Para tareas periódicas recurrentes, Linux ofrece dos mecanismos complementarios. **`cron`** (`crontab -e`) destaca por su sintaxis compacta de 5 campos (`minuto hora día-mes mes día-semana`), ideal para respaldos nocturnos o scripts simples. Sin embargo, **`systemd timers`** aportan registro integrado en `journalctl`, dependencias de red (`After=network-online.target`) y recuperación de ejecuciones perdidas cuando el equipo estuvo apagado (`Persistent=true`).

```text
# Min  Hora  DíaMes  Mes  DíaSem   Comando (crontab -e)
  0    3     *       *    *        /usr/local/bin/backup-gns3.sh
  */15 *     *       *    1-5      /usr/local/bin/check-links.sh
```

Cuando escribas entradas en `crontab`, define rutas absolutas tanto para el script como para los binarios invocados dentro del mismo (ya que `crond` arranca con un `PATH` mínimo como `/usr/bin:/bin`), y controla qué usuarios pueden programar trabajos mediante `/etc/cron.allow`. En sistemas con `systemd timers`, define un archivo `respaldo.service` (`Type=oneshot`) emparejado con `respaldo.timer` (`OnCalendar=daily`, `Persistent=true`) bajo `/etc/systemd/system/`, habilitando siempre el `.timer` con `systemctl enable --now respaldo.timer` y verificando su próxima ejecución con `systemctl list-timers --all`.

## 3. Automatización SSH hacia Routers Cisco en Laboratorio

Para automatizar copias de configuración o auditorías desde `noble-linux` hacia routers Cisco IOS en GNS3 mediante Python (Netmiko/Paramiko) o Ansible, es frecuente encontrarse con equipos IOS antiguos que solo negocian algoritmos heredados como `diffie-hellman-group14-sha1` o `ssh-rsa`. En lugar de degradar la política criptográfica global del servidor Linux, declara excepciones acotadas únicamente al segmento de laboratorio en `~/.ssh/config`:

```text
Host 10.10.0.*
  User admin
  KexAlgorithms +diffie-hellman-group14-sha1
  HostKeyAlgorithms +ssh-rsa
  PubkeyAcceptedAlgorithms +ssh-rsa
```

De esta forma mantienes el endurecimiento OpenSSH moderno para conexiones externas mientras habilitas automatización SSH confiable contra tu topología GNS3.

## 4. Persistencia con `systemd --user`, Quadlet y `systemd timers`

En **RHCSA EX200 (RHEL 9)**, un contenedor Podman rootless se detiene cuando el usuario cierra su sesión SSH salvo que se habilite **lingering** (`loginctl enable-linger <usuario>`) y se registre su unidad de servicio bajo `~/.config/systemd/user/` (o formato moderno **Quadlet** `.container` bajo `~/.config/containers/systemd/`):

```bash
# Generar unidad systemd de usuario y habilitar arranque automático tras reboot
mkdir -p ~/.config/systemd/user
podman generate systemd --new --files --name web-lab
mv container-web-lab.service ~/.config/systemd/user/
sudo loginctl enable-linger $USER
systemctl --user daemon-reload
systemctl --user enable --now container-web-lab.service
```

### Ejemplo Completo de `systemd timer` frente a `cron`
```ini
# /etc/systemd/system/respaldo-net.service
[Unit]
Description=Respaldo diario de configuraciones de red
After=network-online.target

[Service]
Type=oneshot
ExecStart=/usr/local/bin/backup-gns3.sh
```
```ini
# /etc/systemd/system/respaldo-net.timer
[Unit]
Description=Ejecutar respaldo diario a las 03:00

[Timer]
OnCalendar=*-*-* 03:00:00
Persistent=true

[Install]
WantedBy=timers.target
```

## Errores comunes

- Montar volúmenes con `-v /ruta:/destino` olvidando `:Z` o `:z` bajo SELinux Enforcing, obteniendo *Permission denied* dentro del contenedor.
- Intentar publicar `-p 80:80` en Podman rootless sin haber ajustado `ip_unprivileged_port_start` ni haber redirigido el tráfico desde un puerto alto.
- Usar comandos relativos (`tar`, `python3`, `podman`) o asumir variables de `~/.bashrc` dentro de `crontab`, donde el entorno no es interactivo.
- Modificar `/etc/ssh/ssh_config` globalmente para aceptar cifrados débiles hacia todo Internet en lugar de restringirlo por subred en `~/.ssh/config`.

## Checklist antes de avanzar

- [ ] Despliego contenedores Podman rootless con puertos `>=1024` y volúmenes persistentes etiquetados con `:Z`.
- [ ] Redacto y valido expresiones `crontab` de 5 campos usando rutas absolutas y verifico logs en `/var/log/cron` o `journalctl`.
- [ ] Comprendo cuándo preferir un `systemd timer` frente a `cron` (dependencias de servicio y `Persistent=true`).
- [ ] Configuro excepciones SSH acotadas en `~/.ssh/config` para automatizar equipos Cisco IOS en GNS3.
