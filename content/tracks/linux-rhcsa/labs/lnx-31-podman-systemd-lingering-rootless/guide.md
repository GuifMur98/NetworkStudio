# Podman Rootless + Systemd User Service y Lingering Persistente

## Objetivos
- Crea un contenedor Nginx rootless bajo un usuario no privilegiado con volumen persistente y servicio systemd `--user` gestionado con `enable-linger`.
- Configurar, verificar y validar por CLI los resultados exigidos (avanzado · ~45 min).
- Recursos recomendados en GNS3: **1 – 2 GB RAM**.

## Topología
**LNX-POD** (`noble-linux`), **SW1** (`vios-l2`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| LNX-POD | `ens3` | `10.60.1.31/24` | — |

## Tareas
1. Habilita `sudo loginctl enable-linger ubuntu` para permitir servicios en segundo plano sin login.
2. Prepara `~/web_root/index.html` y lanza un contenedor `nginx-rootless` mapeando `-p 8090:80`.
3. Genera el unit file `container-nginx-rootless.service` en `~/.config/systemd/user/`, recarga systemd user y habilítalo.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **LNX-POD**: `loginctl show-user ubuntu | grep Linger` *(35 pts)*
- **LNX-POD**: `ls ~/.config/systemd/user` *(35 pts)*
- **LNX-POD**: `podman ps` *(30 pts)*
