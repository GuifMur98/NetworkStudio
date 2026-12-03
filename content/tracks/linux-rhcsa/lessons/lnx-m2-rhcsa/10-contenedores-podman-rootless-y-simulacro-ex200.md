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
## Contenedores OCI Seguros en Producción: Podman Rootless
En plataformas Red Hat / Rocky / Ubuntu modernas, **Podman** reemplaza la necesidad de un demonio privilegiado corriendo como `root`. Un usuario estándar sin `sudo` puede operar servicios web en producción aislados con namespaces de usuario.

## Despliegue Paso a Paso de Servicio Contenerizado Persistente
```bash
# Como usuario estándar (ej. 'svc_web'), nunca como root:
mkdir -p ~/.config/systemd/user ~/site_data
echo "RHCSA Podman OK" > ~/site_data/index.html

podman run -d --name web-prod -p 8080:80 -v ~/site_data:/usr/share/nginx/html:Z docker.io/library/nginx:alpine
podman generate systemd --new --files --name web-prod
mv container-web-prod.service ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now container-web-prod.service

# Habilitar persistencia tras reboot (como root o con sudo):
sudo loginctl enable-linger svc_web
```

## Checklist Final Estilo RHCSA EX200
Antes de entregar un examen o servidor real:
1. Reinicia el equipo completo (`reboot`) y verifica `mount -a`, `swapon --show`, `getenforce`, `ss -tulpn` y `curl http://localhost:8080`.
2. Comprueba que todo usuario/grupo creado tenga el UID/GID y pertenencia (`id usuario`) solicitada.
