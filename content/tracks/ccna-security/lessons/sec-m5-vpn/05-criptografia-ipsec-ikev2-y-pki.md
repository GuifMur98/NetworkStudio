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

Toda VPN corporativa descansa en primitivas criptográficas precisas. Elegir mal (ej. `DES`, `MD5`, `DH Group 1/2`, IKEv1 Aggressive Mode) expone claves precompartidas a descifrado rápido; elegir **IKEv2 + AES-256 + SHA-256 + DH14+ + PKI/PSK robusta** garantiza confidencialidad real.

## 1. Suite Criptográfica Recomendada vs Obsoleta

| Propósito | Obsoleto (Evitar) | Recomendado Moderno |
| :--- | :--- | :--- |
| **Cifrado Simétrico** | DES, 3DES, RC4 | **AES-128 / AES-256 (CBC o GCM)** |
| **Integridad (HMAC)** | MD5, SHA-1 | **SHA-256 / SHA-384 / SHA-512** |
| **Intercambio de Claves** | DH Group 1, 2, 5 | **DH Group 14 (2048b), 19/20 (ECDH)** |
| **Autenticación Peer** | PSK corta repetida | **Certificados X.509 PKI o PSK larga (> 24 chars)** |

## 2. Flujo IKEv2 (4 Mensajes vs 9 de IKEv1)

1. **`IKE_SA_INIT` (2 paquetes):** negocia algoritmos IKEv2 y realiza intercambio Diffie-Hellman (generando llaves compartidas).
2. **`IKE_AUTH` (2 paquetes):** cifra identidades, autentica (PSK/Certificado) y establece la primera **Child SA (IPsec ESP)** en el mismo viaje.

```cisco
crypto ikev2 proposal PROP_MOD
 encryption aes-cbc-256
 integrity sha256
 group 14
```

## Errores comunes

- En interoperabilidad **Cisco ASA <-> Cisco IOS <-> FortiGate**, olvidar comprobar que el **lifetime (segundos/KB)**, **DH group (PFS)** y **proxy IDs (ACL crypto map)** coincidan.
- En licencias de evaluación de FortiOS KVM o IOS antiguos sin módulo crypto completo, verificar algoritmos disponibles con `?` antes de asumir que `aes-gcm` está activo.

## Checklist antes de avanzar

- [ ] Explicar por qué IKEv2 supera a IKEv1 en robustez y latencia de arranque.
- [ ] Distinguir PFS, AEAD (AES-GCM) y rol de CRL/OCSP en PKI.
- [ ] Construir un túnel entre **Cisco ASAv y Cisco IOS (`vios-l3`)** en GNS3.
