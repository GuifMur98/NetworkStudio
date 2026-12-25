# Servidor Web Nginx/Python HTTPS con TLS Autofirmado y Diagnóstico ss/curl

## Objetivos

- Generar un par clave privada RSA 2048 + certificado digital **X.509 autofirmado** usando `openssl req -x509` en Linux.
- Publicar un servidor web **HTTPS (`TCP 443`)** sobre TLS en `WEB-SRV` (`192.168.80.10/24`) verificando el socket activo y PID con `ss -tulnp`.
- Validar el handshake TLS, cabeceras HTTP (`200 OK`) y campos del certificado (`Subject`, `Issuer`, vigencia) desde `CLI-HOST` usando `curl` y `openssl s_client`.
- Diagnosticar bloqueos habituales de sockets en escucha (`0.0.0.0:443` vs `127.0.0.1:443`), errores de confianza CA y reglas de firewall local.

## Topología

```text
[ WEB-SRV (noble-linux) ] eth0 <-------- 192.168.80.0/24 --------> eth0 [ CLI-HOST (noble-linux) ]
     192.168.80.10/24                                                          192.168.80.20/24
```

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Servicio / Rol |
| :--- | :--- | :--- | :--- |
| `WEB-SRV` | `eth0` | `192.168.80.10/24` | Servidor HTTPS (`TCP 443`) |
| `CLI-HOST` | `eth0` | `192.168.80.20/24` | Cliente de pruebas TLS (`curl` / `openssl`) |

## Tareas

1. **Configuración de red:** Asigna `192.168.80.10/24` en `WEB-SRV` y `192.168.80.20/24` en `CLI-HOST` comprobando conectividad con `ping -c 3 192.168.80.10`.
2. **Emisión de certificado X.509:** En `WEB-SRV`, genera `/tmp/srv.key` y `/tmp/srv.crt` válidos por 365 días mediante `openssl req -x509 -nodes -days 365 -newkey rsa:2048 -subj "/CN=web.lab.local"`.
3. **Despliegue HTTPS y auditoría de socket:** Publica un servidor TLS escuchando en `0.0.0.0:443` (con Nginx o el módulo `http.server` + `ssl` de Python 3) y confirma con `ss -tulnp | grep 443` que escucha en todas las interfaces (`0.0.0.0:443` o `*:443`).
4. **Verificación cliente:** Desde `CLI-HOST`, ejecuta `curl -skI https://192.168.80.10` (debe devolver `200 OK`) y `openssl s_client -connect 192.168.80.10:443 -showcerts` para inspeccionar el certificado presentado.

## Verificación

- En `WEB-SRV`: `ss -tulnp` muestra el puerto `443` en estado `LISTEN`.
- En `CLI-HOST`: `curl -skI https://192.168.80.10` devuelve `HTTP/1.0 200 OK` (o `HTTP/1.1 200 OK`).

## Preguntas de repaso

1. **¿Por qué `curl https://192.168.80.10` falla sin la bandera `-k` (o `--cacert`) en este laboratorio?**
   *Porque el certificado está autofirmado y no ha sido emitido por ninguna Autoridad Certificadora incluida en `/etc/ssl/certs` de `CLI-HOST`.*
2. **¿Qué diferencia hay si `ss -tulnp` muestra `127.0.0.1:443` en lugar de `0.0.0.0:443`?**
   *`127.0.0.1:443` solo acepta conexiones locales desde la propia máquina (`loopback`) y rechazará con `Connection refused` cualquier petición desde `CLI-HOST`.*
3. **¿Qué banderas de `ss -tulnp` muestran los puertos TCP/UDP en escucha junto al proceso propietario?**
   *`-t` (TCP), `-u` (UDP), `-l` (Listening), `-n` (numérico sin resolver DNS/servicios) y `-p` (muestra PID y nombre del proceso con `sudo`).*
4. **¿Qué opción de `openssl req` evita cifrar la clave privada con contraseña para que el servicio arranque automáticamente?**
   *La bandera `-nodes` (no DES), indispensable para que Nginx/Apache/Python arranquen sin pedir passphrase interactiva.*
