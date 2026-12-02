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

Un servidor Linux moderno automatiza copias de seguridad de routers Cisco, ejecuta microservicios en **contenedores Podman rootless** (colectores syslog, servidores web, dashboards) y programa tareas confiables sin intervención humana.

## 1. Podman Rootless con Volumen Persistente SELinux

```bash
podman run -d --name web-lab \
  -p 8080:80 \
  -v /home/admin/web_data:/usr/share/nginx/html:Z \
  nginx:alpine
podman ps
```

*(Recuerda que usuarios no-root no pueden enlazar puertos `< 1024` como `:80` directamente; mapea `-p 8080:80` o ajusta `net.ipv4.ip_unprivileged_port_start`).*

## 2. Programación de Tareas y Automatización

```text
# Min  Hora  DíaMes  Mes  DíaSem   Comando
  0    3     *       *    *        /usr/local/bin/backup-gns3.sh
  */15 *     *       *    1-5      /usr/local/bin/check-links.sh
```

Para automatizar hacia routers Cisco IOS en GNS3 desde `noble-linux`, combina llaves SSH o scripts Python/Ansible ejecutados contra la tabla de inventario del laboratorio.

## Errores comunes

- Montar volúmenes `-v` con SELinux Enforcing olvidando `:Z` / `:z`, provocando error de lectura dentro del contenedor.
- Usar puertos `< 1024` en `podman run -p 80:80` como usuario normal sin privilegios.

## Checklist antes de avanzar

- [ ] Desplegar contenedores rootless con `-v ...:Z`.
- [ ] Leer y redactar expresiones `crontab` de 5 campos sin ambigüedad.
- [ ] Ejecutar comandos automatizados desde Linux hacia Cisco IOS vía SSH/Python.
