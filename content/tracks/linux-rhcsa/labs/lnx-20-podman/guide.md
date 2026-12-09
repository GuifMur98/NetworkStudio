# Contenedores rootless con Podman y systemd

## Objetivos
- Ejecutar contenedores OCI en modo *rootless* (sin privilegios de superusuario) usando `podman`.
- Configurar mapeo de puertos de red desde el host hacia el contenedor (`-p 8080:80`).
- Inspeccionar contenedores en ejecución o detenidos mediante `podman ps -a` y comprender la integración con `systemd --user`.

## Topología
Equipos en GNS3: **SRV1** (`noble-linux`), **GW1** (`vios-l3`).

**Enlaces:**
- `SRV1` (puerto `0` / `ens3`) ↔ `GW1` (puerto `0` / `Gi0/0`)

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.100.10/24` | `—` |

## Tareas
1. Verifica que `podman` está instalado en `SRV1` (`podman --version`) e instala el paquete si fuera necesario.
2. Descarga y ejecuta (o crea) un contenedor llamado `ns-web` basado en una imagen web ligera (como `docker.io/library/nginx:alpine`) mapeando el puerto `8080` del host al puerto `80` del contenedor (`-p 8080:80`).
3. Lista los contenedores registrados con `podman ps -a` y valida el estado y mapeo de puertos.

## Verificación
Ejecuta **Evaluar Laboratorio** tras crear el contenedor; el evaluador automático comprobará en `SRV1`:
- **SRV1**: `podman ps -a` — espera `ns-web` *(100 pts)*

Si el contenedor está corriendo con conexión de red, comprueba la respuesta HTTP local:
```bash
curl -I http://localhost:8080
```

## Preguntas de repaso
- **¿Por qué un contenedor *rootless* con Podman no puede enlazar directamente el puerto TCP `80` sin ajustes adicionales?** Porque en Linux los puertos inferiores a `1024` son puertos privilegiados (`net.ipv4.ip_unprivileged_port_start=1024` por defecto), por lo que un usuario estándar mapea puertos altos como `8080:80`.
- **¿Qué arquitectura usa Podman frente a Docker clásico?** Podman carece de un demonio central con privilegios `root` (`daemonless`); cada contenedor se ejecuta como proceso hijo directo del usuario mediante *user namespaces* (`uidmap`/`subuid`/`subgid`).
- **¿Cómo se consigue que un servicio de contenedor *rootless* arranque al iniciar el servidor sin que el usuario inicie sesión?** Generando la unidad en `~/.config/systemd/user/` y habilitando *lingering* con `loginctl enable-linger <usuario>`.
