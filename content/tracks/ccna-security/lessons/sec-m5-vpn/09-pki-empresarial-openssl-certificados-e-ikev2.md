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
## Confianza Escalable: X.509 e IKEv2
Compartir una misma clave `Pre-Shared Key` entre 50 sucursales significa que comprometer un solo router obliga a reconfigurar los 49 restantes. Una **PKI (Public Key Infrastructure)** resuelve esto emitiendo credenciales únicas firmadas por una **CA (Certificate Authority)** corporativa.

## Flujo Práctico de CA Privada con OpenSSL
En un servidor Linux dedicado como Root CA offline/interna:
```bash
# 1. Crear clave privada y certificado auto-firmado de la CA (10 años)
openssl genrsa -out ca.key 4096
openssl req -x509 -new -nodes -key ca.key -sha256 -days 3650 -subj "/CN=NetworkStudio-Root-CA" -out ca.crt

# 2. Emitir CSR en el endpoint/router y firmarlo con la CA
openssl genrsa -out r1.key 2048
openssl req -new -key r1.key -subj "/CN=R1.corp.local" -out r1.csr
openssl x509 -req -in r1.csr -CA ca.crt -CAkey ca.key -CAcreateserial -out r1.crt -days 825 -sha256
```

## Integración en IKEv2 Cisco IOS
1. Sincroniza la hora del router con NTP (`ntp server ...`) o `clock set` para que la fecha coincida con la validez X.509.
2. Configura `crypto pki trustpoint CORP-CA`, `enrollment terminal` e importa `ca.crt` con `crypto pki authenticate CORP-CA`.
3. Importa el certificado firmado o emite la solicitud con `crypto pki enroll CORP-CA` y enlázalo en el `crypto ikev2 profile`:
   `authentication local rsa-sig` y `authentication remote rsa-sig`.
