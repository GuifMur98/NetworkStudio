---
title: "FortiGate 06 · Certificados Digitales, PKI e Inspección Profunda SSL/TLS"
order: 15
category: "Fortinet FortiGate"
description: "Gestión de certificados X.509 en FortiOS: generación de CSR, importación de CAs, SSL Certificate Inspection vs Deep Inspection y prevención de errores HSTS."
readTimeMinutes: 45
---

# Manual Técnico: Certificados Digitales PKI e Inspección SSL/TLS en FortiGate

Hoy en día, más del **92 % del tráfico web y corporativo en Internet viaja cifrado mediante TLS 1.2 o TLS 1.3**. Desde la perspectiva de la defensa perimetral, el cifrado extremo a extremo sin visibilidad convierte al firewall en un espectador ciego: un archivo ejecutable malicioso descargado desde Google Drive, un script de ransomware enviado por webmail o un canal de Comando y Control (C2) encapsulado sobre HTTPS port 443 atraviesan sin oposición los motores Antivirus, IPS, Data Leak Prevention (DLP) y filtrado de URLs completas si el firewall no descifra ni inspecciona la carga útil.

En **FortiOS 7.x**, la visibilidad criptográfica se articula sobre dos pilares inseparables: la **gestión de Infraestructura de Clave Pública (PKI / X.509)** dentro del firewall y los perfiles **SSL/SSH Inspection**. Comprender con precisión matemática y operativa cuándo aplicar **Certificate Inspection** frente a **SSL Deep Inspection**, cómo integrar FortiGate como una **Subordinate CA (Sub-CA)** dentro de Microsoft ADCS y cómo manejar protocolos modernos como **TLS 1.3**, **HTTP/2** y **QUIC (HTTP/3)** marca la diferencia entre una red segura y una interrupción masiva por errores HSTS y aplicaciones rotas por *Certificate Pinning*.

---

## 1. Arquitectura PKI e Inspección Profunda SSL/TLS en FortiOS

![Cadena PKI e Inspección Profunda SSL/TLS Deep Inspection como Proxy SubCA en FortiOS](/illustrations/manuals/fortigate-06-certificados.svg)

A diferencia de un ataque *Man-in-the-Middle* (MitM) malicioso donde el atacante intenta suplantar identidades sin autorización, la **Inspección Profunda SSL/TLS (*Deep Inspection*)** en FortiGate constituye un **Proxy TLS Transparente Controlado y Autorizado** ejecutado por el demonio **`wad`** (o acelerado por hardware en los procesadores **CP8 / CP9** para el cifrado simétrico/asimétrico).

### Flujo Técnico Paso a Paso del Handshake en Deep Inspection

1. **Intercepción del `Client Hello`:** El navegador del endpoint intenta conectarse a `https://descargas.ejemplo.com/setup.exe`. Envía su mensaje `Client Hello` TCP/443 incluyendo la extensión **SNI (*Server Name Indication*)** con el dominio solicitado y los conjuntos de cifrado (*Cipher Suites*) soportados.
2. **Evaluación de Exenciones (`SSL Exemptions`):** Antes de intervenir criptográficamente, FortiGate compara el SNI y la IP destino contra la lista de exenciones (categorías como *Finance & Banking*, *Health*, aplicaciones con *Certificate Pinning* y FQDNs confiables). Si coincide, cambia automáticamente a modo pasivo (*Certificate Inspection*) para esa sesión sin descifrar el payload.
3. **Handshake Externo (FortiGate ↔ Servidor Real):** Si no hay exención, el proxy `wad` abre una segunda sesión TLS genuina hacia `descargas.ejemplo.com`. El servidor remoto entrega su certificado X.509 público. FortiGate valida:
   - Que la firma digital corresponda a una Autoridad Certificadora pública incluida en su almacén confiable (`CA_Cert`, actualizado por FortiGuard).
   - Que las fechas de validez (`Not Before` / `Not After`) estén vigentes.
   - El estado de revocación mediante **OCSP** (*Online Certificate Status Protocol*) o **CRL**.
   - Si el certificado del servidor externo es autofirmado, caducado o revocado, FortiGate aplica la acción configurada (`block` o `allow` según política de seguridad).
4. **Síntesis Dinámica del Certificado Clonado:** FortiGate toma los atributos del certificado real (Common Name `CN`, *Subject Alternative Names* `SAN`, fechas de vigencia) y **genera al vuelo en memoria RAM** un nuevo par de claves/certificado idéntico para `descargas.ejemplo.com`, firmándolo criptográficamente con su clave privada de **Subordinate CA** (`Fortinet_CA_SSL` o la Sub-CA corporativa importada).
5. **Handshake Interno (Navegador ↔ FortiGate):** FortiGate entrega ese certificado clonado al navegador del usuario y almacena el certificado sintetizado brevemente en caché (`ssl-cert-cache`) para acelerar conexiones concurrentes. Como el endpoint confía en la CA raíz corporativa que firmó la Sub-CA del FortiGate, el candado verde aparece limpio y sin alertas HSTS.
6. **Inspección en Texto Claro y Re-cifrado:** El tráfico HTTP descifrado fluye por los motores Antivirus, Web Filter (evaluando la ruta completa `/setup.exe`), DLP e IPS; si resulta limpio, FortiGate lo re-cifra hacia el otro extremo.

---

## 2. Comparativa Técnica: Certificate Inspection vs Deep Inspection

| Criterio Técnico | SSL Certificate Inspection | SSL Deep Inspection (Proxy TLS) |
| :--- | :--- | :--- |
| **Capas inspeccionadas** | Solo metadatos del handshake (`Client Hello` SNI, `Server Hello`, campos `CN`/`SAN` del certificado) | Handshake completo + **descifrado íntegro de capa de aplicación** (cabeceras HTTP, cuerpos POST/GET, archivos, APIs) |
| **¿Requiere instalar CA en endpoints?** | **No.** Transparente para invitados, BYOD y dispositivos IoT | **Sí (obligatorio).** Debe desplegarse la CA raíz/intermedia vía GPO, Intune o MDM en todos los dispositivos |
| **Alcance de Web Filtering** | Filtra únicamente por **dominio raíz** (`youtube.com`, `google.com`) | Filtra **URL completa** (`youtube.com/watch?v=...`), palabras clave en página, *SafeSearch* estricto y *Tenant Control* (ej. restringir login solo a Microsoft 365 corporativo) |
| **Efectividad de Antivirus / DLP / IPS** | **Nula sobre HTTPS.** Cualquier malware descargado por TLS pasa sin análisis | **Total.** Analiza archivos descargados/subidos, ejecuta CDR en PDFs/Office y detiene exploits TLS/HTTPS |
| **Compatibilidad con *Certificate Pinning*** | 100 % compatible (no altera el certificado del servidor) | Requiere mantener actualizada la lista de exenciones para aplicaciones con pinning estricto |
| **Impacto en Hardware (CPU / RAM)** | Muy bajo; solo procesa los primeros paquetes de la sesión | Moderado a alto; requiere dimensionar memoria de `wad` y aprovechar co-procesadores criptográficos **CP9** |

---

## 3. Gestión PKI en FortiOS: CSR, Sub-CA Corporativa con ADCS y Certificados Locales

En entornos profesionales, usar el certificado por defecto `Fortinet_CA_SSL` es funcional para laboratorios, pero **incorrecto en auditorías de seguridad corporativas** porque cada FortiGate posee una clave distinta no gobernada por la PKI interna y obliga a distribuir manualmente un certificado raíz adicional. La mejor práctica es convertir al FortiGate en una **Subordinate CA (Sub-CA)** emitida por la **PKI corporativa (Microsoft Active Directory Certificate Services - ADCS)**.

### Ventajas de Integrar FortiGate como Sub-CA de ADCS
- Todos los equipos Windows unidos al dominio **ya confían de fábrica** en la Root CA corporativa distribuida por Active Directory; no es necesario desplegar una nueva Root CA en los endpoints para la inspección SSL.
- Permite revocar centralizadamente el certificado del FortiGate desde la PKI en caso de compromiso o reemplazo de hardware.
- El campo de extensión X.509 `Basic Constraints` debe incluir obligatoriamente **`CA:TRUE`** (con `pathlen:0`) y **`Key Usage: Certificate Sign, CRL Sign`**, de lo contrario el FortiGate rechazará usar el certificado como perfil de firma en `ssl-ssh-profile`.

### Flujo de Generación de CSR e Importación

1. **Generación del CSR en FortiOS:** Desde `System > Certificates > Create/Import > Certificate > Generate CSR` (o vía CLI `execute vpn certificate local generate rsa ...`), se crea la clave privada dentro del TPM/almacén cifrado del firewall (la clave privada nunca abandona el FortiGate).
2. **Firma en ADCS con plantilla *Subordinate Certification Authority*:** Se envía el bloque `.csr` a la CA empresarial seleccionando la plantilla `SubCA`.
3. **Importación de la cadena completa:** En FortiGate se importa el certificado firmado (`Local Certificate`) y el certificado de la Root CA corporativa en `Remote CA Certificate` (`CA_Cert_1`). Si existe una CA intermedia entre Root y FortiGate, debe importarse también para que FortiGate entregue la cadena intermedia completa durante el handshake TLS.

---

## 4. Configuración Completa en FortiOS CLI (`ssl-ssh-profile` y Exenciones)

```fortigate
# 1. Revisar certificados locales, vigencia y verificar flag CA:TRUE para Deep Inspection
get vpn certificate local detail
get vpn certificate ca detail

# 2. Crear objetos FQDN y direcciones para aplicaciones con Certificate Pinning o mTLS
config firewall address
    edit "EXEMPT_ZOOM_WILDCARD"
        set type fqdn
        set fqdn "*.zoom.us"
    next
    edit "EXEMPT_TEAMS_M365"
        set type fqdn
        set fqdn "*.teams.microsoft.com"
    next
    edit "EXEMPT_APPLE_PUSH"
        set type fqdn
        set fqdn "*.push.apple.com"
    next
end

# 3. Configurar perfil SSL/SSH Deep Inspection endurecido para FortiOS 7.x
config firewall ssl-ssh-profile
    edit "DEEP_INSPECTION_CORP"
        set comment "Proxy TLS SubCA con bloqueo de TLS obsoleto y exenciones de cumplimiento"
        set caname "SUBCA_CORP_FGT"
        set server-cert-mode replace
        config https
            set ports 443
            set status deep-inspection
            set client-certificate bypass
            set unsupported-ssl-version block
            set unsupported-ssl-cipher block
            set untrusted-ssl-cert block
            set expired-server-cert block
            set revoked-server-cert block
            set sni-server-cert-check strict
            set quic inspect
        end
        config ftps
            set ports 990
            set status deep-inspection
        end
        config imaps
            set ports 993
            set status deep-inspection
        end
        config pop3s
            set ports 995
            set status deep-inspection
        end
        config smtps
            set ports 465
            set status deep-inspection
        end
        config ssl-exempt
            edit 1
                set fortiguard-category 31
            next
            edit 2
                set fortiguard-category 87
            next
            edit 3
                set type address
                set address "EXEMPT_ZOOM_WILDCARD"
            next
            edit 4
                set type address
                set address "EXEMPT_TEAMS_M365"
            next
            edit 5
                set type address
                set address "EXEMPT_APPLE_PUSH"
            next
        end
        set ssl-exemption-ip-rating enable
        set ssl-exemptions-log enable
        set ssl-handshake-log enable
    next
end

# 4. Vincular el perfil en politica de salida en modo Proxy
config firewall policy
    edit 15
        set name "LAN_WEB_DEEP_INSPECTION"
        set srcintf "port2"
        set dstintf "port1"
        set action accept
        set srcaddr "LAN_CORP"
        set dstaddr "all"
        set schedule "always"
        set service "HTTP" "HTTPS" "DNS"
        set inspection-mode proxy
        set utm-status enable
        set ssl-ssh-profile "DEEP_INSPECTION_CORP"
        set av-profile "AV_CORP_STRICT"
        set webfilter-profile "WF_CORP_STANDARD"
        set ips-sensor "IPS_CLIENTES"
        set logtraffic all
        set nat enable
    next
end
```

> **Detalles clave de la configuración anterior:**
> - `set client-certificate bypass`: Si un banco o portal gubernamental solicita autenticación mutua (**mTLS** con certificado de cliente instalado en el navegador o token USB), el proxy no puede reenviar la clave privada del usuario; `bypass` deja pasar la sesión sin romper la autenticación mTLS.
> - `set quic inspect` (FortiOS 7.2+): Chrome y Edge intentan conectar primero vía **HTTP/3 (QUIC sobre UDP/443)**. Sin este ajuste (o sin bloquear QUIC en Application Control), los navegadores evaden el proxy TCP/443 silenciosamente.

---

## 5. Escenario Práctico Resuelto: Despliegue en Navegadores sin Almacén de Windows (Firefox y Linux)

Durante un despliegue corporativo real en una empresa de 900 usuarios, el equipo de seguridad importó correctamente la Sub-CA en ADCS y verificó que Edge y Google Chrome navegaban sin alertas. Sin embargo, los usuarios de **Mozilla Firefox**, herramientas **Python/CLI (`pip`, `git`, `curl`, `npm`)** y contenedores Linux comenzaron a reportar `SEC_ERROR_UNKNOWN_ISSUER` y `SSL: CERTIFICATE_VERIFY_FAILED`.

### Causa Técnica
Microsoft Edge y Chrome consultan nativamente el almacén de certificados de Windows (*Windows Certificate Store*). Por el contrario, **Mozilla Firefox** utiliza su propio almacén interno (`NSS cert9.db`), mientras que lenguajes como Python (`certifi`), Node.js y Java (`cacerts`) utilizan paquetes estáticos de CAs públicas que desconocen la Sub-CA privada de la empresa.

### Solución Paso a Paso en Producción
1. **Para Mozilla Firefox:** Desplegar mediante GPO (plantillas ADMX de Firefox) o política JSON (`policies.json`) el ajuste `ImportEnterpriseRoots = true` (o `security.enterprise_roots.enabled = true` en `about:config`), forzando a Firefox a leer las CAs del sistema operativo Windows.
2. **Para Linux y herramientas DevOps:** Exportar el certificado Root CA corporativo en formato PEM (`corp-root.crt`) e instalarlo en `/usr/local/share/ca-certificates/` seguido de `update-ca-certificates`, además de definir variables de entorno corporativas como `REQUESTS_CA_BUNDLE`, `NODE_EXTRA_CA_CERTS` y `git config --system http.sslCAInfo`.
3. **Para aplicaciones de terceros inmutables (GitHub Desktop, Docker Desktop, actualizaciones de IDE):** Identificar el dominio de telemetría o API con *pinning* en los logs de `Traffic > SSL` y agregarlo en `config ssl-exempt`.

---

## 6. Diagnóstico y Salidas Reales de Depuración (`wad`)

```fortigate
# 1. Verificar estadísticas globales de proxy SSL, fallos de handshake y carga TLS 1.3
FGT-CORE-01 # diagnose wad stats ssl

SSL global statistics:
  total sessions:             48291
  active sessions:            614
  TLS 1.3 sessions:           39410
  TLS 1.2 sessions:           8881
  cert cache hits:            41205
  cert cache misses:          7086
  server untrusted cert:      14
  server expired cert:        3
  client untrusted alerts:    28
  exempted sessions:          1942

# 2. Listar sesiones HTTPS activas inspeccionadas por el demonio WAD
FGT-CORE-01 # diagnose wad session list
Session id=184029 proto=HTTPS src=10.30.12.45:54312 dst=142.250.190.46:443
  sni=drive.google.com  tls_ver=TLS1.3  action=deep-inspection  policy=15

# 3. Limpiar caché de certificados clonados tras renovar la Sub-CA del FortiGate
FGT-CORE-01 # diagnose wad ssl-cert-cache clear

# 4. Capturar fallos de handshake TLS en tiempo real filtrando por IP de cliente
FGT-CORE-01 # diagnose debug reset
FGT-CORE-01 # diagnose wad debug enable category ssl
FGT-CORE-01 # diagnose wad filter src 10.30.12.45
FGT-CORE-01 # diagnose debug enable
```

### Tabla Comparativa de Modos de Inspección SSL/SSH en FortiOS
| Parámetro | No Inspection | Certificate Inspection | Deep Inspection (Sub-CA MITM) |
| :--- | :--- | :--- | :--- |
| **Qué inspecciona** | Solo IP/Puerto L4 | Handshake TLS (`SNI`, `CN`, `SAN`, CA) | Tráfico HTTP/2, URL completa, headers y archivos |
| **Requiere instalar CA en endpoints** | No | No | **Sí** (Root CA vía GPO/MDM obligatoria) |
| **Habilita Web Filtering por categoría** | No | Sí (por dominio/SNI únicamente) | **Sí** (dominio + URL path + SafeSearch) |
| **Habilita AV / IPS / DLP dentro de HTTPS** | No | No (payload permanece cifrado) | **Sí** (descifrado completo en memoria RAM) |
| **Impacto en CPU / `wad`** | Nulo | Mínimo | Medio-Alto (mitigado con `ssl-exempt` y QUIC) |

---

## Errores comunes y troubleshooting en producción

1. **Error `ERR_CERT_AUTHORITY_INVALID` o `HSTS` bloqueando sin botón "Continuar":**
   - **Causa:** El endpoint no tiene instalada la CA raíz que firmó el certificado `caname` del perfil SSL, o el FortiGate no está entregando el certificado intermedio completo.
   - **Solución:** Confirmar con `openssl s_client -connect ejemplo.com:443 -showcerts` desde un cliente si la cadena recibida coincide con la Sub-CA esperada e instalar la Root CA en `Trusted Root Certification Authorities`.
2. **Error `Can't use certificate for deep inspection` al seleccionar un certificado importado:**
   - **Causa:** Se generó un certificado de servidor final (`Leaf Certificate` con `CA:FALSE`) en lugar de un certificado `Subordinate CA` (`CA:TRUE`).
   - **Solución:** Reemitir el CSR contra una plantilla `SubCA` en ADCS o PKI interna y verificar `Basic Constraints: CA:TRUE` en `get vpn certificate local detail`.
3. **Aumento súbito de `client untrusted alerts` en `diagnose wad stats ssl`:**
   - **Causa:** Una aplicación corporativa recién actualizada implementó *Certificate Pinning* y rechaza los certificados firmados por la Sub-CA de FortiGate.
   - **Solución:** Filtrar la IP del cliente con `diagnose wad filter src <IP>` y activar logging de handshakes fallidos (`set ssl-handshake-log enable`) para identificar el SNI exacto y añadirlo a `ssl-exempt`.
4. **Inspección de sitios HTTPS falla o se salta Web Filtering en navegadores Chromium:**
   - **Causa:** El tráfico fluye por **QUIC (UDP/443)** y la política solo permitía `UDP/443` sin inspección QUIC ni bloqueo en Application Control.
   - **Solución:** Habilitar `set quic inspect` en `ssl-ssh-profile` o bloquear la aplicación `QUIC` en Application Control para forzar *fallback* limpio a TLS sobre TCP/443.

---

## Checklist de dominio y verificación rápida

- [ ] Emitir e importar un certificado **Sub-CA corporativo (`CA:TRUE`)** desde la PKI interna (ADCS) en lugar de usar `Fortinet_CA_SSL` genérico en producción.
- [ ] Confirmar que `ImportEnterpriseRoots` está habilitado para Firefox y almacenes personalizados (Python/Java/Linux).
- [ ] Configurar exenciones obligatorias por cumplimiento legal (**Finance & Banking**, **Health**) y por **Certificate Pinning** (M365, Zoom, Apple, Windows Update).
- [ ] Habilitar `set client-certificate bypass` para no interrumpir portales con autenticación mutua mTLS.
- [ ] Controlar el tráfico **QUIC (UDP/443)** mediante `set quic inspect` o bloqueo de aplicación para evitar evasión de Deep Inspection.
- [ ] Mantener `set untrusted-ssl-cert block` y `set expired-server-cert block` para impedir que usuarios acepten certificados maliciosos en Internet.
- [ ] Validar periódicamente `diagnose wad stats ssl` monitorizando incrementos anómalos en `client untrusted alerts` o uso excesivo de memoria de `wad`.
