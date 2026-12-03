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
## Superficie Web Corporativa: Lo Que el Escáner de Puertos No Ve
Que el puerto `TCP 80` o `443` deba estar abierto no significa que sea seguro. Paneles `/admin`, archivos `.bak`, versiones expuestas en headers HTTP y TLS 1.0 antiguo son puertas reales en auditorías autorizadas.

## Flujo Práctico de Enumeración Web
```bash
# 1. Revisión de cabeceras y fingerpinting
curl -sI http://10.88.1.20
whatweb http://10.88.1.20

# 2. Descubrimiento de rutas y archivos sensibles
gobuster dir -u http://10.88.1.20 -w /usr/share/wordlists/dirb/common.txt -x php,txt,bak

# 3. Análisis automatizado de vulnerabilidades web comunes
nikto -h http://10.88.1.20

# 4. Auditoría de versiones y suites TLS en 443
nmap -p 443 --script ssl-enum-ciphers 10.88.1.20
```

## Remediación en Nginx
- Oculta versión exacta: `server_tokens off;`
- Fuerza TLS 1.2/1.3: `ssl_protocols TLSv1.2 TLSv1.3;`
- Añade cabeceras defensivas:
  `add_header X-Frame-Options "SAMEORIGIN" always;`
  `add_header X-Content-Type-Options "nosniff" always;`
