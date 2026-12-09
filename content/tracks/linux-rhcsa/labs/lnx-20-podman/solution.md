# Solución — Contenedores rootless con Podman y systemd

## Comandos completos (`SRV1`)

```bash
podman --version
podman run -d --name ns-web -p 8080:80 docker.io/library/nginx:alpine
podman ps -a
```

*(Si el entorno de laboratorio no dispone de salida a Internet hacia `docker.io`, `podman create` con imagen local precargada o `podman load` registra igualmente el contenedor)*:
```bash
# Respaldo offline si ya existe imagen local nginx:alpine:
# podman run -d --name ns-web -p 8080:80 nginx:alpine || podman create --name ns-web -p 8080:80 nginx:alpine
```

## Explicación técnica
- `podman run -d --name ns-web -p 8080:80 docker.io/library/nginx:alpine` ejecuta en segundo plano (`-d`) un contenedor OCI sin privilegios `root` utilizando *user namespaces* asignados al usuario `ubuntu` en `/etc/subuid` y `/etc/subgid`.
- El parámetro `-p 8080:80` utiliza el proxy de red de usuario (`slirp4netns` o `pasta`) para reenviar el tráfico del puerto no privilegiado `8080` en el host hacia el puerto `80` dentro del espacio de red del contenedor.
- `podman ps -a` lista todos los contenedores pertenecientes al almacén local del usuario actual (`~/.local/share/containers/storage`), confirmando la presencia de `ns-web`.

## Verificación esperada
```bash
podman ps -a
# CONTAINER ID  IMAGE                           COMMAND               CREATED        STATUS        PORTS                 NAMES
# a1b2c3d4e5f6  docker.io/library/nginx:alpine  nginx -g daemon o...  5 seconds ago  Up 4 seconds  0.0.0.0:8080->80/tcp  ns-web
```
