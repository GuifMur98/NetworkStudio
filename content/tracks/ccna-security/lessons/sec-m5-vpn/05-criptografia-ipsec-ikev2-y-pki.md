---
title: "Criptografía Aplicada, Túneles IPsec IKEv2 y Certificados Digitales PKI"
order: 5
duration: 50
objectives:
  - "Distinguir algoritmos modernos simétricos (AES-GCM/CBC), asimétricos (RSA/ECDSA), hashing (SHA-256) e intercambio Diffie-Hellman."
  - "Comparar mejoras arquitectónicas de IKEv2 (RFC 7296) frente a IKEv1 Main/Aggressive Mode."
  - "Comprender la cadena de confianza PKI X.509 (CA Raíz, CSR, CRL/OCSP) frente a llaves precompartidas PSK."
examTopics: ["SEC-5.1", "SEC-5.2"]
lab: "sec-22-asav-ios-ipsec-vpn"
quiz:
  - q: "¿Por qué IKEv2 ha reemplazado a IKEv1 Main Mode en implementaciones IPsec empresariales modernas?"
    options:
      - "Reduce mensajes de negociación a 4, integra NAT-T y Dead Peer Detection nativos, permite autenticación asimétrica y EAP"
      - "No usa cifrado AES"
      - "Funciona únicamente sobre TCP port 80"
      - "Elimina por completo las asociaciones de seguridad SA"
    answer: 0
    explain: "IKEv2 simplifica la negociación (IKE_SA_INIT + IKE_AUTH en 4 paquetes), soporta EAP y autenticación asimétrica, y evita ambigüedades de IKEv1."
  - q: "¿Qué algoritmo ofrece conjuntamente confidencialidad cifrada e integridad autenticada (AEAD) en IPsec moderno?"
    options:
      - "AES-GCM (Galois/Counter Mode)"
      - "DES"
      - "MD5 sin cifrado"
      - "3DES-CBC"
    answer: 0
    explain: "AES-GCM provee Authenticated Encryption with Associated Data (AEAD), ofreciendo mejor rendimiento y seguridad que AES-CBC + HMAC por separado."
  - q: "¿Qué función cumple Perfect Forward Secrecy (PFS) en IPsec Phase 2 / Child SA?"
    options:
      - "Fuerza un nuevo intercambio Diffie-Hellman por cada clave de sesión de datos, impidiendo descifrar tráfico pasado si la clave larga del peer es comprometida"
      - "Deshabilita la expiración de SAs"
      - "Comprime las cabeceras TCP"
      - "Sustituye a la autoridad certificadora CA"
    answer: 0
    explain: "PFS genera llaves efímeras independientes para cada Child SA garantizando confidencialidad histórica."
  - q: "¿Qué diferencia a CRL de OCSP para verificar si un certificado X.509 fue revocado antes de su fecha de caducidad?"
    options:
      - "CRL descarga la lista completa de revocados periódicamente; OCSP consulta en tiempo real el estado específico de un certificado"
      - "OCSP solo sirve para claves WEP"
      - "CRL se usa únicamente en DHCP"
      - "Son nombres distintos del mismo puerto TCP"
    answer: 0
    explain: "OCSP responde al instante si un certificado sigue válido evitando descargar listas CRL extensas."
---
## Para qué sirve este tema

Toda VPN corporativa Site-to-Site o de acceso remoto descansa sobre decisiones criptográficas concretas. Elegir primitivas obsoletas —como `DES`, `3DES`, `MD5`, `SHA-1` o grupos Diffie-Hellman débiles (`DH Group 1/2/5`)— expone los túneles a ataques de fuerza bruta, colisiones o precomputación Logjam. En cambio, diseñar túneles con **IKEv2 (RFC 7296)**, cifrado autenticado **AES-GCM** (o AES-CBC + SHA-256), **Perfect Forward Secrecy (DH14/ECDH 19+)** y **certificados X.509 PKI** garantiza confidencialidad, integridad y escalabilidad entre sedes heterogéneas (Cisco IOS, ASAv y FortiGate).

## Suite criptográfica moderna frente a algoritmos obsoletos

| Función criptográfica | Algoritmos obsoletos (prohibidos) | Estándar recomendado actual | Propósito técnico |
| :--- | :--- | :--- | :--- |
| **Cifrado simétrico** | DES (56b), 3DES, RC4 | **AES-128 / AES-256 (GCM o CBC)** | Confidencialidad de los datos de usuario en tránsito (ESP) |
| **Integridad / HMAC** | MD5, SHA-1 | **SHA-256, SHA-384, SHA-512** (o AEAD integrado en GCM) | Garantizar que el paquete no fue alterado en ruta ni suplantado |
| **Intercambio de claves** | DH Group 1 (768b), 2 (1024b), 5 (1536b) | **DH Group 14 (2048b), 19/20 (ECDH P-256/P-384)** | Acordar claves de sesión sobre un canal inseguro sin enviarlas |
| **Autenticación del peer** | PSK corta o compartida entre muchas sedes | **Certificados X.509 (RSA/ECDSA)** o PSK única > 24 caracteres | Verificar la identidad criptográfica de cada extremo VPN |

Los algoritmos **AEAD (Authenticated Encryption with Associated Data)** como **AES-GCM** combinan confidencialidad e integridad en una sola operación matemática paralelizable en hardware (AES-NI), eliminando errores de composición Encrypt-then-MAC y reduciendo latencia respecto a `AES-CBC + HMAC-SHA256`.

## Negociación IKEv2 frente a IKEv1 y arquitectura ESP

**IKEv1** requería 6 paquetes en *Main Mode* (o 3 inseguros en *Aggressive Mode* que exponían el hash de la PSK sin cifrar) más otros 3 paquetes en *Quick Mode* (9 en total) para levantar un túnel. **IKEv2** reduce todo el establecimiento inicial a **4 mensajes** en dos intercambios:

1. **`IKE_SA_INIT` (2 paquetes en UDP 500):** los peers negocian la propuesta IKEv2 (cifrado, integridad, PRF y grupo DH), intercambian nonces y realizan el cálculo **Diffie-Hellman**. A partir de aquí ya existe una clave compartida para proteger el canal de control.
2. **`IKE_AUTH` (2 paquetes cifrados, UDP 500 o UDP 4500 si hay NAT):** autentican sus identidades (certificado RSA/ECDSA, PSK o EAP), intercambian los **Traffic Selectors (Proxy IDs)** y negocian directamente la primera **Child SA (IPsec ESP, protocolo IP 50)**.

Además, IKEv2 integra de forma nativa **NAT-Traversal (NAT-T, UDP 4500)**, **Dead Peer Detection (DPD)**, fragmentación IKE y **autenticación asimétrica** (por ejemplo, el hub se autentica con certificado X.509 y los usuarios remotos con EAP). En la fase de datos (**Child SA**), habilitar **Perfect Forward Secrecy (PFS)** obliga a ejecutar un nuevo intercambio Diffie-Hellman independiente al negociar o renovar la Child SA, de modo que comprometer la clave maestra futura nunca permita descifrar capturas ESP del pasado.

## Configuración IKEv2 en Cisco IOS (`vios-l3`) y verificación de SAs

El bloque IKEv2 en Cisco IOS separa claramente los parámetros de Fase 1 (`proposal`, `policy`, `keyring`, `profile`) y de Fase 2 (`transform-set`, `crypto map` o `tunnel protection` con VTI):

```text
! 1. Propuesta y política IKEv2 (Fase 1)
crypto ikev2 proposal PROP_IKEV2_MOD
 encryption aes-cbc-256
 integrity sha256
 group 14
!
crypto ikev2 policy POL_IKEV2_MOD
 proposal PROP_IKEV2_MOD
!
! 2. Llavero y perfil IKEv2 (PSK robusta; ver lección PKI para certificados)
crypto ikev2 keyring KR_SITES
 peer ASA_HQ
  address 203.0.113.2
  pre-shared-key local VpnSuperClaveCompleja2026!
  pre-shared-key remote VpnSuperClaveCompleja2026!
!
crypto ikev2 profile PROF_ASA_HQ
 match identity remote address 203.0.113.2 255.255.255.255
 authentication local pre-share
 authentication remote pre-share
 keyring local KR_SITES
 dpd 10 3 periodic
!
! 3. Transform-Set IPsec ESP (Fase 2 / Child SA) y Crypto Map con PFS
crypto ipsec transform-set TS_AES256_SHA256 esp-aes 256 esp-sha256-hmac
 mode tunnel
!
ip access-list extended ACL_VPN_TRAFICO
 permit ip 10.10.1.0 0.0.0.255 10.20.1.0 0.0.0.255
!
crypto map CMAP_WAN 10 ipsec-isakmp
 set peer 203.0.113.2
 set transform-set TS_AES256_SHA256
 set ikev2-profile PROF_ASA_HQ
 set pfs group14
 match address ACL_VPN_TRAFICO
!
interface GigabitEthernet0/0
 crypto map CMAP_WAN
```

Para confirmar que ambas fases levantaron y que los paquetes se cifran (`#pkts encaps` / `#pkts decaps` incrementándose):

```text
R1# show crypto ikev2 sa detailed
 IPv4 Crypto IKEv2  SA
Tunnel-id Local                 Remote                fvrf/ivrf            Status
1         203.0.113.1/500       203.0.113.2/500       none/none            READY
      Encr: AES-CBC, keysize: 256, PRF: SHA256, Hash: SHA256, DH Grp:14, Auth sign: PSK

R1# show crypto ipsec sa interface GigabitEthernet0/0 | include pkts encaps|pkts decaps|Status
    #pkts encaps: 42, #pkts encrypt: 42, #pkts digest: 42
    #pkts decaps: 42, #pkts decrypt: 42, #pkts verify: 42
```

En un despliegue con **PKI X.509**, cada dispositivo verifica la cadena de confianza hasta la CA raíz y comprueba la vigencia/revocación del certificado del peer mediante **CRL** (lista periódica de números de serie revocados) u **OCSP** (consulta en tiempo real), resolviendo el problema de rotación de claves en redes de decenas de sedes.

## Errores comunes

- **Incompatibilidad de Proxy IDs (Traffic Selectors) entre Cisco IOS, ASAv y FortiGate:** si un extremo declara `10.10.1.0/24 <-> 10.20.1.0/24` y el otro usa `0.0.0.0/0` (típico en interfaces VTI frente a Crypto Map sin selector específico), `IKE_AUTH` fallará con `TS_UNACCEPTABLE`.
- **Habilitar PFS en un extremo (`set pfs group14`) y omitirlo en el otro:** la Child SA será rechazada durante el intercambio `IKE_AUTH` o durante el rekey de Fase 2.
- **No eximir el tráfico VPN del NAT Overload de salida:** si el router o firewall aplica PAT sobre los paquetes dirigidos a la subred remota antes de evaluarlos contra la ACL del `crypto map`, el tráfico nunca coincidirá con el selector VPN y saldrá sin cifrar hacia Internet.
- **Olvidar abrir UDP 500, UDP 4500 y protocolo IP 50 (ESP)** en la ACL perimetral WAN del router o firewall.

## Checklist antes de avanzar

- [ ] Seleccionar algoritmos vigentes (AES-GCM/AES-CBC, SHA-256+, DH14/ECDH) descartando DES, 3DES, MD5 y DH1/2/5.
- [ ] Explicar los 4 mensajes de IKEv2 (`IKE_SA_INIT` + `IKE_AUTH`), NAT-T y el rol de PFS.
- [ ] Diferenciar verificación de revocación por CRL frente a OCSP en despliegues PKI.
- [ ] Diagnosticar túneles VPN verificando `show crypto ikev2 sa detailed` y los contadores `encaps/decaps` en `show crypto ipsec sa`.
