---
title: "Contenedores Podman Rootless con Systemd Lingering y Simulacro RHCSA EX200"
order: 10
duration: 50
objectives:
  - "Desplegar contenedores **Podman** sin privilegios root (`rootless`) con volúmenes persistentes etiquetados `:Z` para SELinux."
  - "Generar archivos unitarios de usuario (`podman generate systemd`) y habilitar `loginctl enable-linger` para arranque automático al reboot."
  - "Integrar almacenamiento LVM, usuarios, cron/systemd, firewalld y contenedores en un flujo completo estilo examen RHCSA."
examTopics: ["Podman-Rootless", "Lingering", "RHCSA-Mock"]
lab: "lnx-32-simulacro-integrador-ex200"
quiz:
  - q: "¿Qué comando de `loginctl` permite que el servicio systemd `--user` de un contenedor Podman rootless arranque automáticamente cuando el servidor enciende sin haber iniciado sesión interactiva?"
    options:
      - "`loginctl enable-linger <usuario>`"
      - "`systemctl enable docker.socket`"
      - "`chmod +s /usr/bin/podman`"
      - "`usermod -aG wheel`"
    answer: 0
    explain: "Sin lingering, el gestor `systemd --user` se detiene en cuanto el usuario cierra su última sesión SSH."
  - q: "Al montar un directorio del host en un contenedor Podman (`-v /home/ops/html:/usr/share/nginx/html:Z`), ¿qué hace el sufijo `:Z`?"
    options:
      - "Reetiqueta el directorio del host con el contexto privado MCS de SELinux adecuado para ese contenedor específico"
      - "Comprime los archivos con gzip en tiempo real"
      - "Borra el contenido al detener el contenedor"
      - "Expone el puerto 80 hacia Internet"
    answer: 0
    explain: "`:Z` (etiqueta privada) o `:z` (compartida) evita errores `Permission denied` por SELinux dentro del contenedor."
  - q: "¿Por qué un contenedor rootless en Linux no puede enlazar directamente puertos TCP menores a 1024 (como el puerto `80`) por defecto?"
    options:
      - "Por seguridad del kernel (`net.ipv4.ip_unprivileged_port_start=1024`), recomendándose mapear `-p 8080:80` en host o ajustar dicho sysctl"
      - "Porque Podman solo soporta UDP"
      - "Porque TCP 80 pertenece exclusivamente a SSH"
      - "Porque Linux no tiene puertos privilegiados"
    answer: 0
    explain: "Exponer `-p 8080:80` y permitir `8080/tcp` en firewalld/ufw mantiene el contenedor completamente sin privilegios."
  - q: "¿Qué diferencia clave destaca a **Podman** frente al demonio clásico de Docker?"
    options:
      - "Arquitectura **daemonless** (fork/exec directo sin servicio root en segundo plano) y soporte nativo rootless + systemd/Quadlet"
      - "Podman no usa imágenes OCI"
      - "Podman solo corre en Windows Server"
      - "Podman requiere siempre privilegios root globales"
    answer: 0
    explain: "Cada contenedor Podman corre como proceso hijo directo del usuario o systemd unit, reduciendo la superficie de ataque."
---
## Para qué sirve este tema

En plataformas Enterprise Linux modernas (RHEL 9, Rocky Linux 9, AlmaLinux 9 y Ubuntu 24.04), los contenedores OCI se despliegan con **Podman** sin necesidad de un demonio privilegiado corriendo como `root`. Un usuario estándar puede operar microservicios productivos aislados mediante *user namespaces*, con volúmenes persistentes etiquetados por SELinux y gestionados directamente por **`systemd --user`** para sobrevivir a reinicios completos. Además, dominar la integración de contenedores junto con redes, LVM, usuarios y SELinux constituye el cierre estratégico del examen **RHCSA EX200**.

## 1. Podman Rootless, Registros OCI y Volúmenes Persistentes

Antes de ejecutar una imagen desde un registro privado o público (`registry.redhat.io`, `quay.io`, `docker.io`), autentícate si es necesario con `podman login`, descarga la imagen con `podman pull` o construye una personalizada con `podman build -t miapp:1.0 .` a partir de un `Containerfile`.

Cuando ejecutes el contenedor en modo **rootless** (iniciando sesión real del usuario vía SSH o `machinectl shell usuario@`, **nunca** mediante `su - usuario` porque `su` no inicializa correctamente la sesión `DBUS_SESSION_BUS_ADDRESS` ni `XDG_RUNTIME_DIR` para `systemd --user`), respeta dos reglas críticas:

1. **Puertos no privilegiados:** El kernel impide a usuarios sin `root` enlazar puertos `< 1024`; mapea un puerto alto en el host (por ejemplo `-p 8080:80`) y abre `8080/tcp` en `firewalld`.
2. **Etiquetado SELinux de volúmenes:** Añade **`:Z`** al final del montaje `-v /ruta/host:/ruta/contenedor:Z` para reetiquetar el directorio con el contexto MCS privado del contenedor (`container_file_t`), o `:z` si varios contenedores comparten ese volumen.

## 2. Persistencia con `systemd --user`, Quadlet y `loginctl enable-linger`

Por defecto, en cuanto un usuario cierra su última sesión SSH, `systemd` detiene su instancia `--user` y todos sus contenedores rootless se apagan. Para que un contenedor arranque automáticamente al encender el servidor sin que nadie haya iniciado sesión, debes activar **`loginctl enable-linger <usuario>`** (como `root`).

| Enfoque de integración | Cómo se genera | Ventajas principales | Estado en RHEL 9 / RHCSA |
| :--- | :--- | :--- | :--- |
| **`podman generate systemd`** | `podman generate systemd --new --files --name web` | Genera archivos `.service` listos para copiar en `~/.config/systemd/user/` | Clásico y ampliamente evaluado en guías EX200 |
| **Quadlet (`.container`)** | Archivo declarativo en `~/.config/containers/systemd/web.container` | Más limpio, mantenible y traducido automáticamente por un generador systemd | Estándar moderno recomendado en Podman >= 4.4 / RHEL 9.2+ |

A continuación se muestra el flujo completo y comprobado para desplegar un contenedor web rootless persistente con `podman generate systemd` y `enable-linger`:

```bash
# 1. Como root, habilitar lingering para el usuario de servicio 'svc_web'
sudo loginctl enable-linger svc_web
loginctl show-user svc_web | grep Linger

# 2. Entrar como 'svc_web' con sesión systemd completa (SSH o machinectl)
mkdir -p ~/.config/systemd/user ~/site_data
echo "RHCSA Podman OK" > ~/site_data/index.html

# 3. Lanzar contenedor y generar unidad systemd con --new
podman run -d --name web-prod -p 8080:80 \
  -v ~/site_data:/usr/share/nginx/html:Z \
  docker.io/library/nginx:alpine

podman generate systemd --new --files --name web-prod
mv container-web-prod.service ~/.config/systemd/user/

# 4. Detener el contenedor manual y ceder control completo a systemd --user
podman stop web-prod && podman rm web-prod
systemctl --user daemon-reload
systemctl --user enable --now container-web-prod.service
systemctl --user status container-web-prod.service --no-pager
```

## 3. Estrategia de Simulacro Integral RHCSA EX200

En un examen real o simulacro integrador de 3 horas, el criterio definitivo de aprobación es que **todo funcione automáticamente después de un reinicio limpio (`reboot`)**. Ordena tu trabajo para evitar bloqueos en cascada:

1. **Acceso y Red:** Si no tienes clave `root`, aplica primero `rd.break` + `/.autorelabel`. Luego valida `nmcli con show`, hostname (`hostnamectl`) y repositorios (`dnf repolist`).
2. **Almacenamiento:** Crea particiones, LVM, Swap y edita `/etc/fstab` con `UUID=`, ejecutando siempre `systemctl daemon-reload && mount -a` y `swapon -a`.
3. **Usuarios, Permisos y SELinux:** Crea usuarios/grupos con sus UIDs/GIDs exactos, directorios `2770` con ACLs, servicios web con `semanage fcontext`/`port` y booleanos `setsebool -P`.
4. **Servicios, Cron y Podman:** Configura unidades `systemd`, `crontab`, AutoFS y contenedores rootless con `enable-linger`.
5. **Validación Post-Reboot:** Reinicia el servidor al menos 15 minutos antes del cierre y comprueba `getenforce`, `lsblk -f`, `mount -a`, `swapon --show`, `ss -tulnp`, `curl http://localhost:8080` y `id <usuario>`.

## Errores comunes

- Usar `su - svc_web` en lugar de SSH o `machinectl shell svc_web@` y recibir el error *Failed to connect to bus: No medium found* al ejecutar `systemctl --user`.
- Olvidar `sudo loginctl enable-linger svc_web`: el servicio funciona mientras estás conectado, pero desaparece tras reiniciar el servidor.
- Generar la unidad con `podman generate systemd` sin `--new` o sin eliminar el contenedor manual previo antes de activar el servicio `systemd --user`.
- Confiar en que las configuraciones funcionan sin ejecutar una prueba real de `reboot` al finalizar el simulacro.

## Checklist antes de avanzar

- [ ] Despliego contenedores Podman rootless con puertos `>=1024` y volúmenes `:Z` compatibles con SELinux Enforcing.
- [ ] Conozco tanto `podman generate systemd --new --files` como el modelo declarativo Quadlet (`.container`).
- [ ] Habilito `loginctl enable-linger` y gestiono servicios con `systemctl --user enable --now`.
- [ ] Verifico toda la infraestructura (red, `fstab`, swap, SELinux, firewall y contenedores) tras un `reboot` completo.
