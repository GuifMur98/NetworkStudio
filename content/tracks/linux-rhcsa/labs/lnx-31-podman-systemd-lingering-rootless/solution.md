# Solución — Podman Rootless + Systemd User Service y Lingering Persistente

## 1. Activación de `linger`, despliegue rootless y generación de unidad `systemd`

En **Podman** sin privilegios (`rootless`), cada contenedor corre bajo el espacio de nombres del usuario estándar (`ubuntu`). Sin embargo, por defecto `systemd` destruye la instancia `--user` en cuanto el usuario cierra su sesión SSH. Al habilitar **`loginctl enable-linger ubuntu`**, el sistema mantiene viva la sesión de servicios de usuario desde el arranque del servidor. Asimismo, el sufijo **`:Z`** en el volumen monta el directorio con la etiqueta privada SELinux adecuada, y el mapeo **`-p 8090:80`** evita la restricción del kernel sobre puertos privilegiados `< 1024`.

```bash
# 1. Habilitar persistencia de servicios systemd --user para el usuario 'ubuntu'
sudo loginctl enable-linger ubuntu

# 2. Crear directorio web persistente y estructura systemd de usuario
mkdir -p ~/web_root ~/.config/systemd/user
echo "Podman Systemd OK" > ~/web_root/index.html

# 3. Desplegar contenedor rootless mapeando puerto alto 8090 -> 80 con volumen :Z
podman run -d --name nginx-rootless -p 8090:80 \
  -v ~/web_root:/usr/share/nginx/html:Z \
  docker.io/library/nginx:alpine

# 4. Generar archivo unitario persistente (--new crea/destruye contenedor limpio en cada start/stop)
cd ~/.config/systemd/user
podman generate systemd --new --files --name nginx-rootless

# 5. Transferir control del ciclo de vida a systemd --user
podman stop nginx-rootless && podman rm nginx-rootless
systemctl --user daemon-reload
systemctl --user enable --now container-nginx-rootless.service
```

## 2. Verificación de persistencia y servicio HTTP

```bash
loginctl show-user ubuntu | grep Linger
ls -l ~/.config/systemd/user/container-nginx-rootless.service
systemctl --user status container-nginx-rootless.service --no-pager
podman ps
curl -s http://localhost:8090
```
