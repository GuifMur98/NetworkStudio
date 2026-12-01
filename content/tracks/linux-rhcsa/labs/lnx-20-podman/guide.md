### Contenedores rootless con Podman y systemd
Ejecuta contenedores OCI sin privilegios root con Podman, mapea puertos y genera servicio systemd.

#### Comandos clave
```bash
podman --version
podman run -d --name ns-web -p 8080:80 docker.io/library/nginx:alpine 2>/dev/null || podman create --name ns-web nginx:alpine
```
