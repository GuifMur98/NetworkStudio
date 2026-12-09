# Auditoría Web: Gobuster, Inspección de Cabeceras HTTP y Remediación Nginx

## Objetivos
- Usa KALI-AUD para descubrir rutas expuestas en WEB-SRV (`gobuster`/`curl`) y aplica hardening de cabeceras de seguridad y `server_tokens off` en Nginx.
- Configurar, verificar y validar por CLI los resultados exigidos (intermedio · ~35 min).
- Recursos recomendados en GNS3: **1 – 2 GB RAM**.

## Topología
**KALI-AUD** (`ubuntu-wireless-24-04-202604`), **SW1** (`vios-l2`), **WEB-SRV** (`noble-linux`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| KALI-AUD | `ens3` | `10.88.1.50/24` | — |
| WEB-SRV | `ens3` | `10.88.1.20/24` | — |

## Tareas
1. En WEB-SRV levanta Nginx en el puerto 80 exponiendo `/var/www/html/backup-debug.txt` como hallazgo simulado.
2. Desde KALI-AUD verifica el descubrimiento con `curl -sI http://10.88.1.20` y `gobuster`/diccionario local.
3. Endurece WEB-SRV añadiendo `server_tokens off;`, cabecera `X-Frame-Options DENY` y eliminando `backup-debug.txt`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **WEB-SRV**: `grep -rn 'server_tokens off' /etc/nginx/` *(50 pts)*
- **KALI-AUD**: `curl -sI http://10.88.1.20` *(50 pts)*

## Preguntas de repaso

1. **¿Qué logra la directiva `server_tokens off;` en la configuración de Nginx?**
   *Oculta el número exacto de versión de Nginx en la cabecera `Server` de las respuestas HTTP y en las páginas de error predeterminadas, dificultando la correlación automática con CVEs específicos.*
2. **¿Para qué sirve la cabecera de respuesta HTTP `X-Frame-Options: DENY`?**
   *Indica al navegador que no permita cargar el sitio dentro de elementos `<frame>`, `<iframe>` o `<object>`, mitigando ataques de *Clickjacking*.*
3. **¿Cómo funciona la enumeración con `gobuster dir` y qué riesgo detecta?**
   *Realiza peticiones HTTP paralelas probando rutas a partir de un diccionario y analiza los códigos de estado (`200`, `301`, `403`) para localizar respaldos, paneles administrativos o archivos olvidados como `backup-debug.txt`.*
