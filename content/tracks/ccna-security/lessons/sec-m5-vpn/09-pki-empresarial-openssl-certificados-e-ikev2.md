---
title: "PKI Empresarial con OpenSSL: Autoridades Certificadoras (CA) y VPN IKEv2"
order: 9
duration: 45
objectives:
  - "Generar una Root CA privada, solicitudes CSR y certificados X.509 firmados mediante OpenSSL."
  - "Comprender el rol de los Trustpoints, CRL y OCSP al validar identidad de peers VPN sin Pre-Shared Keys estáticas."
  - "Migrar túneles IPSec IKEv2 de PSK a autenticación por certificados digitales (RSA/ECDSA)."
examTopics: ["PKI", "OpenSSL", "X.509", "IKEv2-Cert"]
lab: "sec-29-openssl-pki-ca-e-ikev2"
quiz:
  - q: "¿Por qué una infraestructura PKI supera a las Pre-Shared Keys (PSK) en despliegues IPSec de gran escala?"
    options:
      - "Permite revocar individualmente un certificado comprometido (CRL/OCSP) sin cambiar claves en cientos de routers remotos"
      - "Elimina el uso de cifrado simétrico AES"
      - "Hace innecesario el protocolo IKEv2"
      - "No requiere sincronización horaria NTP"
    answer: 0
    explain: "Cada nodo verifica firmas contra el certificado raíz de la CA confiable y comprueba que el peer no figure revocado."
  - q: "¿Qué contiene exactamente un CSR (Certificate Signing Request) generado antes de emitir un certificado?"
    options:
      - "La clave pública del solicitante y sus atributos de identidad (CN, SAN) firmados con su propia clave privada, sin incluir la clave privada"
      - "La clave privada de la Autoridad Certificadora"
      - "La tabla de enrutamiento BGP"
      - "Una lista de contraseñas en texto claro"
    answer: 0
    explain: "La clave privada jamás debe salir del dispositivo solicitante; el CSR solo transporta la clave pública y el Subject."
  - q: "¿Por qué la sincronización de reloj mediante **NTP** es crítica cuando los firewalls validan certificados X.509 en IKEv2?"
    options:
      - "Si el reloj local está fuera de la ventana `Not Before / Not After` del certificado o la CRL, la autenticación falla aunque el certificado sea legítimo"
      - "NTP genera las claves RSA"
      - "IKEv2 transmite la hora en texto claro como contraseña"
      - "OpenSSL no funciona sin NTP cada minuto"
    answer: 0
    explain: "Una desviación horaria de años (fecha de fábrica) hace rechazar certificados recién firmados como 'not yet valid'."
  - q: "En Cisco IOS, ¿qué objeto almacena la confianza hacia la CA raíz junto con el par de claves y certificado local del router?"
    options:
      - "crypto pki trustpoint"
      - "crypto map"
      - "route-map"
      - "object-group"
    answer: 0
    explain: "El `trustpoint` agrupa el método de enrolamiento (manual/SCEP), la CA raíz autenticada y el certificado firmado del router."
---
## Para qué sirve este tema

Compartir una misma **Pre-Shared Key (PSK)** entre cincuenta sucursales crea un punto único de fallo operativo: si un router remoto es robado o comprometido, hay que reconfigurar manualmente los cuarenta y nueve equipos restantes. Implementar una **PKI (Public Key Infrastructure)** privada con **OpenSSL** permite emitir certificados X.509 únicos para cada router o firewall, autenticar túneles **IPsec IKEv2** mediante firmas digitales (`rsa-sig` / `ecdsa-sig`) y revocar individualmente cualquier peer comprometido sin interrumpir el resto de la red.

## Componentes de una PKI empresarial y verificación de estado

| Elemento / Artefacto | Función criptográfica | Dónde reside o se publica | Riesgo si falla o se expone |
| :--- | :--- | :--- | :--- |
| **Root CA (`ca.key`, `ca.crt`)** | Firma certificados finales o de CAs subordinadas | Servidor offline o PKI interna protegida | El robo de `ca.key` compromete toda la confianza de la organización |
| **Par de claves local (`r1.key`)** | Clave privada del dispositivo para firmar `IKE_AUTH` | Almacenamiento seguro NVRAM/TPM del router (nunca sale del equipo) | Suplantación de identidad del peer VPN concreto |
| **CSR (`r1.csr`)** | Solicitud con clave pública, Subject (`CN`) y SAN | Se envía del router a la CA para ser firmado | Sin impacto confidencial, pero requiere validación de identidad antes de firmar |
| **Certificado X.509 (`r1.crt`)** | Vincula identidad + clave pública + vigencia firmada por la CA | En el router y enviado al peer remoto en `IKE_AUTH` | Rechazo de túneles si expira o si el reloj NTP está desfasado |
| **CRL / OCSP** | Lista o consulta en línea de certificados revocados antes de caducar | Servidor HTTP/LDAP interno accesible por los routers | Un equipo robado podría seguir levantando túneles válidos |

En despliegues reales sobre Cisco IOS o ASAv, un **Trustpoint** (`crypto pki trustpoint`) encapsula la referencia al certificado raíz de la CA, el método de enrolamiento (**manual/terminal**, **SCEP** automático vía HTTP o importación PKCS#12) y la ruta de consulta CRL/OCSP.

## Flujo práctico de CA privada y emisión de certificados con OpenSSL

En un servidor Linux que actúa como Autoridad Certificadora interna, generamos primero la Root CA y posteriormente firmamos los certificados de los routers `R1` y `R2` incluyendo extensiones X.509 (`subjectAltName` y `extendedKeyUsage`) compatibles con IKEv2:

```bash
# 1. Crear clave privada RSA 4096 y certificado autofirmado de la Root CA
openssl genrsa -aes256 -out ca.key 4096
openssl req -x509 -new -key ca.key -sha256 -days 3650 \
  -subj "/C=ES/O=NetworkStudio/CN=NetworkStudio-Root-CA" -out ca.crt

# 2. Generar archivo de extensiones para autenticación IKEv2/IPsec en R1
cat << 'EOF' > r1_ext.cnf
basicConstraints=CA:FALSE
keyUsage=digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth,clientAuth,ikeIntermediate
subjectAltName=DNS:R1.corp.local,IP:203.0.113.1
EOF

# 3. Generar clave y CSR de R1 (o recibir el CSR desde Cisco IOS) y firmar
openssl genrsa -out r1.key 2048
openssl req -new -key r1.key -subj "/C=ES/O=NetworkStudio/CN=R1.corp.local" -out r1.csr
openssl x509 -req -in r1.csr -CA ca.crt -CAkey ca.key -CAcreateserial \
  -out r1.crt -days 825 -sha256 -extfile r1_ext.cnf

# 4. Empaquetar en PKCS#12 o inspeccionar vigencia y SAN del certificado firmado
openssl x509 -in r1.crt -noout -text | grep -E "Subject:|Not Before|Not After|DNS:"
```

Observa dos buenas prácticas clave en el ejemplo: proteger `ca.key` con contraseña (`-aes256`) y añadir `subjectAltName` (`DNS` e `IP`), ya que los motores modernos de validación IKEv2 (Cisco IOS XE, FortiOS, strongSwan) validan la identidad remota contra el campo SAN además del Common Name (`CN`).

## Integración en Cisco IOS: NTP, Trustpoint y perfil IKEv2 con firma RSA

Antes de autenticar la CA en Cisco IOS, **sincroniza el reloj del router** con NTP (o `clock set` en laboratorio sin NTP), pues todo certificado X.509 valida las fechas `Not Before` y `Not After`.

```text
ntp server 10.10.99.50
ip domain-name corp.local
crypto key generate rsa label KEY_VPN modulus 2048 exportable
!
crypto pki trustpoint TP_CORP_CA
 enrollment terminal
 subject-name CN=R1.corp.local,O=NetworkStudio
 revocation-check none
 rsakeypair KEY_VPN
!
! Autenticar CA raíz (pegar ca.crt) y enrolar CSR (pegar r1.crt firmado)
crypto pki authenticate TP_CORP_CA
crypto pki enroll TP_CORP_CA
!
crypto ikev2 profile PROF_PKI_HQ
 match identity remote fqdn domain corp.local
 identity local fqdn R1.corp.local
 authentication local rsa-sig
 authentication remote rsa-sig
 pki trustpoint TP_CORP_CA
```

Comprueba la cadena de confianza y que la sesión IKEv2 negoció autenticación `RSASIG`:

```text
R1# show crypto pki certificates verbose TP_CORP_CA
Certificate
  Status: Available
  Subject: cn=R1.corp.local,o=NetworkStudio
  Issuer: cn=NetworkStudio-Root-CA,o=NetworkStudio
  Validity Date: start date: 10:15:00 UTC Dec 7 2026, end date: 10:15:00 UTC Mar 11 2029
CA Certificate
  Status: Available
  Subject: cn=NetworkStudio-Root-CA,o=NetworkStudio

R1# show crypto ikev2 sa detailed | include Auth|Status
1  203.0.113.1/500  203.0.113.2/500  none/none  READY
      Encr: AES-CBC, keysize: 256, PRF: SHA256, Hash: SHA256, DH Grp:14, Auth sign: RSASIG
```

Cuando necesites revocación activa, sustituye `revocation-check none` por `revocation-check crl` apuntando vía HTTP al punto de distribución CDP (`cdp-url http://10.10.99.50/ca.crl`).

## Errores comunes

- **Reloj del router sin sincronizar (`show clock` en fecha de fábrica):** provoca rechazo en `IKE_AUTH` con `%PKI-3-CERT_VALIDATION_FAIL` o certificado aún no válido.
- **Dejar `revocation-check crl` activo cuando la CA no publica CRL accesible por HTTP/LDAP:** Cisco IOS rechaza por defecto el certificado del peer si no puede descargar la CRL.
- **Omitir `subjectAltName` o usar un `match identity remote` incorrecto:** si la identidad enviada no coincide con la extensión SAN o el perfil IKEv2, la autenticación falla.
- **Usar claves RSA menores a 2048 bits o exponer `ca.key` sin cifrar:** las plataformas modernas rechazan módulos débiles en firmas SHA-256.

## Checklist antes de avanzar

- [ ] Diferenciar los archivos `ca.key`, `ca.crt`, `r1.key`, `r1.csr` y `r1.crt` en el ciclo PKI.
- [ ] Generar una Root CA privada y firmar certificados con SAN mediante OpenSSL.
- [ ] Configurar NTP, `crypto pki trustpoint`, `authenticate`/`enroll` y `rsa-sig` en un perfil IKEv2.
- [ ] Validar vigencia, cadena de confianza y autenticación `RSASIG` con `show crypto pki certificates` y `show crypto ikev2 sa`.
