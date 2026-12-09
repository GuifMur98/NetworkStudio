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

## Preguntas de repaso
1. **¿Por qué `semanage fcontext` por sí solo no cambia las etiquetas actuales de `/srv/webapp`?**
   - `semanage fcontext` solo registra la regla en la política persistente; es necesario ejecutar `restorecon -Rv /srv/webapp` para re-etiquetar los archivos y subdirectorios existentes en disco.
2. **¿Qué diferencia hay entre `chcon` y `semanage fcontext` + `restorecon`?**
   - `chcon` aplica un cambio temporal que se pierde si se ejecuta un relabel completo del sistema (`/.autorelabel`), mientras que `semanage fcontext` persiste la política.
3. **¿Por qué Nginx falla al arrancar en TCP `8282` en RHEL/Rocky con SELinux en modo `enforcing`?**
   - Porque el puerto `8282` no está autorizado bajo el tipo `http_port_t`; debe añadirse con `semanage port -a -t http_port_t -p tcp 8282`.
