# SELinux / AppArmor Práctico: Contextos de Archivo, Puertos y Servicios Web

## Objetivos
- Audita etiquetas de seguridad del servidor web Nginx escuchando en el puerto personalizado TCP/8282 sirviendo contenido desde `/srv/webapp`.
- Configurar, verificar y validar por CLI los resultados exigidos (intermedio · ~35 min).
- Recursos recomendados en GNS3: **1 – 2 GB RAM**.

## Topología
**LNX-SEC** (`noble-linux`), **SW1** (`vios-l2`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| LNX-SEC | `ens3` | `10.60.1.12/24` | — |

## Tareas
1. Crea el directorio `/srv/webapp` con `index.html` conteniendo 'SELinux Web OK'.
2. Configura Nginx en `/etc/nginx/sites-available/webapp` escuchando en `8282` con root `/srv/webapp`.
3. Si SELinux está activo (`command -v semanage`), añade `semanage fcontext -a -t httpd_sys_content_t '/srv/webapp(/.*)?'` + `restorecon -Rv /srv/webapp` y puerto 8282; permite TCP 8282 en firewall.
4. Valida respuesta HTTP 200 local con `curl http://localhost:8282`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **LNX-SEC**: `curl -s http://localhost:8282` *(50 pts)*
- **LNX-SEC**: `ss -tulpn | grep 8282` *(50 pts)*
