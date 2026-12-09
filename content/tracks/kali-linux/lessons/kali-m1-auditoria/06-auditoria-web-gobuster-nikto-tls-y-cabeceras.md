---
title: "Auditoría Web y TLS: Gobuster, Nikto, Inspección de Cabeceras y Certificados"
order: 6
duration: 45
objectives:
  - "Descubrir rutas ocultas, paneles de administración y respaldos (`.bak`, `.env`, `/admin`) con **Gobuster** o `ffuf`."
  - "Ejecutar análisis de configuración web y servidores con **Nikto**, `whatweb` y `curl -I` validando cabeceras de seguridad (`HSTS`, `CSP`, `X-Frame-Options`)."
  - "Auditar versiones TLS obsoletas (TLSv1.0/1.1) y cifrados débiles usando `nmap --script ssl-enum-ciphers`."
examTopics: ["KALI-3.1", "Gobuster", "Nikto", "TLS-Audit"]
lab: "kali-06-auditoria-web-gobuster-nikto"
quiz:
  - q: "¿Qué descubre el comando `gobuster dir -u http://10.88.1.20 -w /usr/share/wordlists/dirb/common.txt`?"
    options:
      - "Directorios y archivos HTTP existentes mediante fuerza bruta de diccionario analizando códigos de estado 200/301/403"
      - "Claves privadas IPSec"
      - "Tablas MAC de capa 2"
      - "Rutas OSPF del router"
    answer: 0
    explain: "El enumerador de rutas localiza paneles olvidados (`/backup`, `/phpinfo.php`, `/admin`) no enlazados en el menú público."
  - q: "¿Qué riesgo expone un servidor web cuando carece de la cabecera `Strict-Transport-Security` (HSTS) y `X-Frame-Options: DENY`?"
    options:
      - "Queda vulnerable a ataques de degradación SSL-Stripping y Clickjacking mediante iframes invisibles"
      - "Impide que HTTP funcione en el puerto 80"
      - "Desactiva el certificado TLS del firewall"
      - "Provoca errores de BGP"
    answer: 0
    explain: "Las cabeceras HTTP defensivas instruyen al navegador para forzar HTTPS y prohibir incrustación maliciosa."
  - q: "¿Por qué las auditorías TLS reportan como hallazgo mantener habilitados protocolos SSLv3, TLSv1.0 o TLSv1.1 en portales web/VPN?"
    options:
      - "Son protocolos obsoletos vulnerables a ataques criptográficos conocidos (POODLE, BEAST) y no cumplen PCI-DSS / NIST"
      - "Porque consumen demasiada RAM"
      - "Porque no funcionan sobre IPv4"
      - "Porque bloquean TCP 443"
    answer: 0
    explain: "El estándar actual exige TLS 1.2 como mínimo y TLS 1.3 recomendado con PFS (ECDHE)."
  - q: "¿Qué revela la herramienta `curl -sI http://servidor` durante una fase inicial de reconocimiento HTTP?"
    options:
      - "Cabeceras Server (ej. versión exacta Nginx/Apache), cookies sin `HttpOnly/Secure`, métodos permitidos y políticas CSP/CORS"
      - "El archivo `/etc/shadow` completo"
      - "La topología CDP del switch"
      - "El tráfico ICMP del kernel"
    answer: 0
    explain: "La exposición `Server: nginx/1.18.0 (Ubuntu)` facilita identificar software desactualizado; conviene ocultar `server_tokens off;`."
---
## Para qué sirve este tema

Que los puertos `TCP 80` y `TCP 443` deban estar abiertos en un portal corporativo o interfaz de gestión no implica que la superficie web sea segura. Paneles administrativos olvidados (`/admin`, `/manager`), copias de seguridad descargables (`config.php.bak`, `.env`, `.git/HEAD`), versiones de servidor filtradas en cabeceras HTTP, ausencia de defensas de navegador y suites **TLS obsoletas (TLSv1.0/1.1)** son vectores frecuentes en auditorías reales. Combinar **Gobuster**, **Nikto**, `curl`/`whatweb` y `nmap --script ssl-enum-ciphers` permite evaluar tanto la capa de aplicación como la capa criptográfica de transporte.

## Cabeceras de seguridad HTTP y vectores que mitigan

Cuando el servidor responde por HTTP/HTTPS, las cabeceras instruyen al navegador del usuario sobre cómo proteger la sesión y evitar ataques del lado cliente:

| Cabecera HTTP | Valor recomendado | Ataque o riesgo que mitiga |
| :--- | :--- | :--- |
| **`Strict-Transport-Security` (HSTS)** | `max-age=31536000; includeSubDomains` | Ataques de degradación **SSL-Stripping** que interceptan la primera petición HTTP |
| **`X-Frame-Options`** | `DENY` o `SAMEORIGIN` | **Clickjacking** mediante `<iframe>` invisibles incrustados en sitios maliciosos |
| **`X-Content-Type-Options`** | `nosniff` | **MIME-Sniffing**, impidiendo que el navegador ejecute como JavaScript un archivo subido como texto/imagen |
| **`Content-Security-Policy` (CSP)** | `default-src 'self'; object-src 'none'` | Mitiga **Cross-Site Scripting (XSS)** restringiendo orígenes válidos de scripts y recursos |
| **`Server` / `X-Powered-By`** | Ocultar versión (`server_tokens off;`) | Dificulta el *fingerprinting* automatizado de CVEs específicos de Nginx/Apache/PHP |

## Flujo práctico de enumeración web y auditoría TLS

Una auditoría web de infraestructura sigue cuatro pasos ordenados y controlados para no saturar el servidor objetivo:

```bash
# 1. Inspección de cabeceras de respuesta, redirecciones y tecnología (fingerprinting)
curl -sILk https://10.88.1.20
whatweb http://10.88.1.20

# 2. Descubrimiento de directorios y archivos sensibles por diccionario con Gobuster
gobuster dir -u http://10.88.1.20 -w /usr/share/wordlists/dirb/common.txt \
  -x php,txt,bak,env,conf -t 20 -b 404 -o gobuster_web.txt

# 3. Escaneo de configuraciones inseguras, métodos HTTP (PUT/TRACE) y archivos comunes con Nikto
nikto -h http://10.88.1.20 -Tuning 123b -o nikto_report.txt

# 4. Auditoría de versiones SSL/TLS y suites de cifrado soportadas
nmap -p 443 --script ssl-enum-ciphers,ssl-cert 10.88.1.20
```

En la salida de **`gobuster`**, presta especial atención no solo a códigos `200 OK`, sino también a `301/302` (redirección a login de panel admin) y `403 Forbidden` (el recurso existe pero restringido). En la salida de **`ssl-enum-ciphers`**, Nmap clasifica cada protocolo y suite de cifrado con una calificación (`A` hasta `F`):

```text
| ssl-enum-ciphers:
|   TLSv1.0:
|     ciphers:
|       TLS_RSA_WITH_AES_128_CBC_SHA (rsa 2048) - A
|     warnings:
|       64-bit block cipher / TLSv1.0 deprecated (PCI-DSS / NIST)
|   TLSv1.2:
|     ciphers:
|       TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384 (secp256r1) - A
|_  least strength: A
```

La presencia de **TLSv1.0** o **TLSv1.1**, cifrados con **RC4/3DES/DES** o intercambio de claves RSA estático sin **ECDHE** (sin Perfect Forward Secrecy) constituye un hallazgo de cumplimiento y seguridad criptográfica que debe remediarse.

## Hardening completo en Nginx y verificación

Para corregir los hallazgos en un servidor web **Nginx**, se endurece el bloque `server` aplicando TLS moderno, cabeceras de seguridad, ocultamiento de versión y bloqueo de archivos ocultos o respaldos:

```text
server {
    listen 443 ssl http2;
    server_name portal.corp.local;

    # 1. Ocultar versión exacta de Nginx
    server_tokens off;

    # 2. Solo TLSv1.2 y TLSv1.3 con suites AEAD + PFS (ECDHE)
    ssl_certificate     /etc/ssl/certs/portal.crt;
    ssl_certificate_key /etc/ssl/private/portal.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers on;

    # 3. Cabeceras de seguridad HTTP
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Content-Security-Policy "default-src 'self';" always;

    # 4. Denegar acceso público a archivos ocultos (.env, .git, .htaccess) y respaldos
    location ~ /\.(?!well-known) {
        deny all;
    }
    location ~* \.(bak|old|sql|swp)$ {
        deny all;
    }
}
```

Tras validar sintaxis con `sudo nginx -t && sudo systemctl reload nginx`, repite `curl -sI https://10.88.1.20` y `nmap -p 443 --script ssl-enum-ciphers 10.88.1.20` para confirmar que TLSv1.0/1.1 desaparecieron y las cabeceras aparecen en la respuesta.

## Inspección Detallada de Certificados X.509 (`openssl s_client`) y Apache Hardening

Además de `ssl-enum-ciphers`, un auditor verifica la cadena completa del certificado presentado por el servidor (Subject Alternative Name, fechas de expiración, emisor CA y soporte OCSP Stapling) mediante **`openssl s_client`**:

```bash
# Inspeccionar certificado completo, fechas notBefore/notAfter y cadena de confianza
echo | openssl s_client -connect 10.88.1.20:443 -servername portal.corp.local 2>/dev/null \
  | openssl x509 -noout -subject -issuer -dates -ext subjectAltName
```

### Equivalente de Hardening TLS y Cabeceras en Apache HTTP Server (`mod_ssl` + `mod_headers`)
Si el servidor auditado corre sobre Apache en Rocky Linux / Ubuntu:

```apache
ServerTokens Prod
ServerSignature Off
SSLProtocol -all +TLSv1.2 +TLSv1.3
SSLCipherSuite ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-RSA-AES256-GCM-SHA384
SSLHonorCipherOrder on

Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"
Header always set X-Frame-Options "SAMEORIGIN"
Header always set X-Content-Type-Options "nosniff"
```

## Errores comunes

- **Dejar `gobuster` usando el flag `-t 100` (100 hilos) contra servidores embebidos o aplicaciones frágiles:** puede generar un DoS accidental o disparar bloqueos WAF antes de enumerar las rutas clave.
- **Configurar `Strict-Transport-Security` (HSTS) en un entorno donde el certificado TLS aún no es válido o falta HTTPS en subdominios:** los navegadores impedirán omitir la advertencia de certificado hasta que expire el `max-age`.
- **Olvidar el parámetro `always` en `add_header` de Nginx:** sin `always`, Nginx no incluye las cabeceras de seguridad en respuestas de error `403`, `404` o `500`.
- **Confiar únicamente en `nikto` para rutas personalizadas de aplicación:** Nikto busca firmas conocidas y configuraciones genéricas; siempre debe complementarse con `gobuster`/`ffuf` y un diccionario adaptado a la tecnología detectada.

## Checklist antes de avanzar

- [ ] Analizar cabeceras de respuesta HTTP y tecnologías expuestas mediante `curl -sI` y `whatweb`.
- [ ] Descubrir rutas ocultas y extensiones sensibles (`.bak`, `.env`) con `gobuster dir`.
- [ ] Auditar protocolos TLS obsoletos y ausencia de PFS usando `nmap --script ssl-enum-ciphers`.
- [ ] Aplicar hardening en Nginx (`server_tokens off`, TLS 1.2/1.3, HSTS, CSP, X-Frame-Options) y validar con re-test.
