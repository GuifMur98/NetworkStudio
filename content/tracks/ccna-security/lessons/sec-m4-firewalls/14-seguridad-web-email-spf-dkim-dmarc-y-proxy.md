---
title: "Seguridad de Correo (SPF, DKIM, DMARC, Cisco ESA) y Secure Web Gateway (SWG / DLP)"
order: 14
duration: 50
objectives:
  - "Configurar y auditar registros DNS SPF, DKIM y DMARC para prevenir suplantación de identidad y BEC."
  - "Explicar el pipeline de inspección de un gateway de correo corporativo (Cisco Secure Email / ESA) incluyendo HAT, RAT, AMP y DLP."
  - "Diferenciar el despliegue explícito frente al transparente de un Secure Web Gateway (SWG), la inspección TLS y los controles DLP anti-exfiltración."
examTopics: ["SCOR 4.1", "SCOR 4.2"]
lab: "sec-33-seguridad-email-web-y-hardening-tls"
quiz:
  - q: "¿Por qué un registro SPF válido falla con frecuencia cuando un mensaje legítimo pasa por un reenviador de correo (auto-forwarding)?"
    options:
      - "Porque SPF valida la IP del servidor SMTP emisor actual contra el dominio del Return-Path (RFC5321.MailFrom), y el servidor intermedio que reenvía no suele estar incluido en el SPF del remitente original"
      - "Porque SPF cifra únicamente las cabeceras To y Cc"
      - "Porque SPF requiere certificados X.509 en cada cliente MUA"
      - "Porque SPF solo funciona sobre el puerto UDP 53"
    answer: 0
    explain: "Cuando un servidor intermedio reenvía un correo sin reescribir el Return-Path (SRS), la conexión llega desde la IP del reenviador; si esa IP falta en el SPF origen, SPF falla, por lo que DMARC también acepta DKIM alineado."
  - q: "Para que un correo supere la validación DMARC con política 'p=reject', ¿qué condición debe cumplirse?"
    options:
      - "Al menos SPF o DKIM debe aprobar la verificación criptográfica/IP y además estar alineado con el dominio visible en la cabecera From (RFC5322.From)"
      - "Basta con que el registro MX apunte a un servidor con TLS 1.3"
      - "El servidor receptor debe ignorar la cabecera From y usar solo el campo Subject"
      - "Tanto SPF como DKIM deben estar en modo 'p=none' simultáneamente"
    answer: 0
    explain: "DMARC exige autenticación más alineamiento: el dominio validado por SPF (MailFrom) o DKIM (d=) debe coincidir de forma estricta o relajada con el dominio de la cabecera From."
  - q: "En Cisco Secure Email (ESA), ¿qué tabla controla qué servidores SMTP externos tienen permiso para conectarse y qué límites de reputación/tasa se les aplican antes de aceptar mensajes?"
    options:
      - "HAT (Host Access Table) junto con SenderBase / Talos Reputation"
      - "Tabla MAC CAM de Capa 2"
      - "BGP Neighbor Table"
      - "Tabla de enrutamiento OSPF LSDB"
    answer: 0
    explain: "La Host Access Table (HAT) evalúa la IP y reputación del remitente en la conexión inicial para rechazar, limitar (throttle) o aceptar tráfico antes de analizar el contenido; la RAT valida los destinatarios internos."
  - q: "¿Qué implicación crítica tiene habilitar inspección TLS (SSL Decryption) en un Secure Web Gateway (SWG) corporativo?"
    options:
      - "El proxy termina la sesión TLS del cliente usando un certificado firmado por la CA interna corporativa, por lo que requiere instalar esa CA raíz en los endpoints y definir excepciones para sitios bancarios o de salud"
      - "Elimina el cifrado en Internet enviando el tráfico en HTTP plano hacia los servidores públicos"
      - "Impide que los navegadores usen DNS"
      - "Reemplaza la necesidad de direcciones IP en los clientes"
    answer: 0
    explain: "Para inspeccionar payloads HTTPS, el SWG actúa como intermediario autorizado firmando certificados dinámicos con la CA interna confiable por los endpoints y manteniendo listas de bypass por privacidad."
---

## Para qué sirve este tema

Más del 80% de los compromisos empresariales iniciales ingresan por dos vectores hacia los usuarios: **correo electrónico** (*phishing*, *Business Email Compromise* o adjuntos maliciosos) y **navegación web** (descargas *drive-by*, C2 o exfiltración hacia nubes no autorizadas). Un firewall L3/L4 tradicional deja abiertos los puertos TCP `25`/`587` y `80`/`443`, por lo que es ciego ante suplantación de remitentes o malware cifrado en HTTPS. Dominar la triada **SPF, DKIM y DMARC**, el pipeline de **Cisco ESA** y los proxies **SWG con inspección TLS y DLP** cierra esa brecha en capa 7.

## Autenticación de Correo: SPF, DKIM y DMARC

El protocolo SMTP (`RFC 5321`) no autentica al remitente de forma nativa: cualquier host puede declarar en `From:` una dirección corporativa falsa. Para impedir el *domain spoofing* operan tres registros DNS coordinados:

```text
[Servidor Remitente] --SMTP--> [Gateway Receptor]
                                   |-- 1. DNS TXT SPF        --> ¿IP autorizada para RFC5321.MailFrom?
                                   |-- 2. DNS _domainkey     --> ¿Firma DKIM (d=) válida e íntegra?
                                   '-- 3. DNS _dmarc         --> ¿SPF o DKIM alineado con RFC5322.From?
```

| Estándar | Ubicación DNS | Qué Valida | Mecanismo Técnico | Limitación Principal |
| :--- | :--- | :--- | :--- | :--- |
| **SPF** | `TXT` en raíz del dominio (`corp.local`) | IP emisora frente a `Return-Path` (`MailFrom`) | Mecanismos `ip4`, `include`, `a`, `mx` y calificador (`-all`, `~all`) | Máximo **10 DNS lookups** (`RFC 7208`) y falla en reenvíos SMTP clásicos |
| **DKIM** | `TXT` en `selector._domainkey.corp.local` | Integridad de cabeceras/cuerpo y dominio firmante `d=` | Firma RSA (2048 bits) o Ed25519 en cabecera `DKIM-Signature` | No evalúa la cabecera `From` visible por sí solo |
| **DMARC** | `TXT` en `_dmarc.corp.local` | Alineamiento con `RFC5322.From` y acción de rechazo | Políticas `p=none/quarantine/reject`, `adkim`/`aspf` (`r`/`s`) y reportes `rua` | Activar `p=reject` sin auditar `rua` bloquea envíos SaaS legítimos |

En una zona BIND9 corporativa, los tres registros se publican de la siguiente forma:

```dns
corp.local.            3600 IN TXT "v=spf1 ip4:10.40.10.10 include:_spf.mailcloud.example -all"
s2026._domainkey       3600 IN TXT "v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA..."
_dmarc.corp.local.     3600 IN TXT "v=DMARC1; p=reject; sp=reject; adkim=s; aspf=s; pct=100; rua=mailto:dmarc@corp.local"
```

El despliegue seguro avanza desde `p=none` (recolección de reportes XML `rua` para inventariar emisores legítimos) hacia `p=quarantine` y finalmente `p=reject`.

```bash
dig +short TXT corp.local @10.40.10.10
dig +short TXT s2026._domainkey.corp.local @10.40.10.10
dig +short TXT _dmarc.corp.local @10.40.10.10
```

## Cisco Secure Email (ESA) y Prevención de Fuga de Datos (DLP)

Un gateway de correo dedicado como **Cisco Secure Email Appliance (ESA)** filtra tráfico mediante un pipeline secuencial que descarta amenazas tempranas antes de consumir CPU en análisis profundos:

1. **HAT (*Host Access Table*):** Evalúa la IP remitente contra inteligencia de reputación (**Cisco Talos**) para rechazar o limitar conexiones SMTP maliciosas antes de recibir el mensaje.
2. **RAT (*Recipient Access Table*):** Verifica contra LDAP/Active Directory que el destinatario exista, frenando ataques de enumeración de buzones.
3. **Anti-Spam, Graymail y Outbreak Filters:** Clasifica correo masivo y retiene temporalmente adjuntos sospechosos mientras se publican nuevas firmas.
4. **AMP (*Advanced Malware Protection*) y Threat Grid:** Compara hashes SHA-256 y detona archivos desconocidos en *sandbox*.
5. **Filtros de Contenido y DLP Saliente:** Detecta números de tarjeta (PCI), PII o documentos confidenciales salientes, aplicando cuarentena o cifrado automático (**STARTTLS / CRES**).

## Secure Web Gateway (SWG): Modos, Inspección TLS y DLP

Un **SWG** (Cisco WSA, Squid o proxy cloud) protege la navegación HTTP/HTTPS y bloquea exfiltración hacia sitios no sancionados:

| Modo SWG | Cómo Redirige el Tráfico | Ventajas | Consideraciones / Desventajas |
| :--- | :--- | :--- | :--- |
| **Proxy Explícito** (`3128`/`8080`) | Navegador configurado manualmente o mediante archivo **PAC/WPAD** | Autenticación directa (`Kerberos`/`NTLM`), diagnóstico sencillo e inspección TLS estable | Requiere ACL en router/firewall bloqueando salida directa TCP `80`/`443` |
| **Proxy Transparente** (`WCCP`/`PBR`) | Router o firewall intercepta `80`/`443` hacia el SWG sin tocar el cliente | Cobertura sin agente para invitados o IoT | Autenticación compleja (pxGrid/ISE) y posibles fallos en apps con *certificate pinning* |

Para analizar malware o fugas **DLP** dentro de HTTPS, el SWG realiza **inspección TLS**: termina el túnel del cliente usando certificados dinámicos firmados por la **CA interna corporativa** (instalada previamente en los endpoints por GPO o MDM) e inicia una segunda sesión TLS hacia el servidor web de destino. Los portales financieros, médicos o con *certificate pinning* deben excluirse mediante listas de *bypass* documentadas. Asimismo, los portales y proxies inversos corporativos deben restringir protocolos a **TLS 1.2 y TLS 1.3** con cifrados AEAD y cabecera HSTS para impedir ataques de degradación (*downgrade*):

```nginx
server {
    listen 443 ssl;
    server_name portal.corp.local;
    ssl_certificate     /etc/ssl/certs/portal.corp.local.crt;
    ssl_certificate_key /etc/ssl/private/portal.corp.local.key;
    ssl_protocols       TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers on;
    ssl_ciphers "ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-RSA-AES128-GCM-SHA256";
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
}
```

La validación criptográfica desde el cliente confirma que TLS 1.2/1.3 negocian correctamente y que TLS 1.0 es rechazado:

```bash
openssl s_client -connect 10.40.10.10:443 -tls1_2 </dev/null
openssl s_client -connect 10.40.10.10:443 -tls1_3 </dev/null
openssl s_client -connect 10.40.10.10:443 -tls1 </dev/null
```

## Errores comunes

- **Exceder los 10 lookups DNS en SPF:** Encadenar demasiados `include:` genera `PermError`, invalidando la verificación SPF del dominio.
- **Publicar DMARC `p=reject` sin fase previa `p=none`:** Rechaza correos legítimos de CRM, ERP o plataformas de facturación no inventariadas.
- **Permitir tráfico directo 80/443 en `R-EDGE` al usar proxy explícito:** Cualquier usuario o malware desactiva el proxy y evade el filtrado SWG/DLP.
- **Descifrar TLS de banca o salud sin excepciones (*bypass*):** Incumple normativas de privacidad y rompe aplicaciones con *certificate pinning*.

## Checklist antes de avanzar

- [ ] Diferencio el alcance de **SPF** (`MailFrom`), **DKIM** (`_domainkey`) y **DMARC** (alineamiento con `From`).
- [ ] Describo el pipeline de **Cisco ESA** (HAT → RAT → Anti-Spam/AMP → DLP).
- [ ] Comparo proxy explícito (PAC) vs transparente (WCCP/PBR) y configuro bypass TLS.
- [ ] Valido protocolos **TLSv1.2/TLSv1.3** y rechazo de TLS 1.0 con `openssl s_client`.
