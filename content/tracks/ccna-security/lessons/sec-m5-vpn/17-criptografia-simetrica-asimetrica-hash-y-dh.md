---
title: "Criptografía Aplicada: Simétrica, Asimétrica, Hash, Diffie-Hellman y Modos IPsec"
order: 17
duration: 45
objectives:
  - "Comparar el cifrado simétrico (AES-GCM, 3DES) y asimétrico (RSA, ECDSA) según rendimiento, gestión de claves y caso de uso."
  - "Explicar el rol de las funciones hash (SHA-256/SHA-3), HMAC, firmas digitales y grupos Diffie-Hellman (DH 14, 19, 20) en el establecimiento seguro de túneles."
  - "Diferenciar los protocolos IPsec AH y ESP en modo Transporte frente a modo Túnel y la evolución de IKEv1 hacia IKEv2."
examTopics: ["IINS-1.3", "SEC-5.1"]
lab: "sec-14-vpn-ipsec-ios"
quiz:
  - q: "¿Cuál es la principal ventaja operativa de combinar criptografía asimétrica y simétrica en protocolos como TLS e IPsec?"
    options:
      - "La criptografía asimétrica autentica e intercambia material de clave, mientras la simétrica cifra el tráfico masivo a alta velocidad."
      - "La criptografía asimétrica cifra gigabytes de tráfico de datos con menor uso de CPU que AES."
      - "La criptografía simétrica no requiere nunca compartir la clave entre emisor y receptor."
      - "Permite prescindir de algoritmos de integridad como SHA-256."
    answer: 0
    explain: "Los algoritmos asimétricos (RSA/ECDH) son computacionalmente costosos pero resuelven la autenticación y el acuerdo inicial; AES cifra los datos de usuario de forma eficiente."
  - q: "¿Qué propiedad criptográfica garantiza un código HMAC-SHA256 que un hash SHA-256 simple por sí solo NO puede ofrecer?"
    options:
      - "Compresión sin pérdida de la cabecera IP original."
      - "Autenticación del origen e integridad ligada a una clave secreta compartida."
      - "Cifrado reversible del payload TCP en tránsito."
      - "Intercambio automático de certificados X.509 sin autoridad certificadora."
    answer: 1
    explain: "Cualquier atacante puede recalcular un SHA-256 sin clave si modifica el mensaje; HMAC incorpora una clave secreta compartida verificando tanto integridad como autenticidad."
  - q: "¿Por qué el protocolo IPsec AH (IP Protocol 51) falla frecuentemente cuando existe NAT/PAT en la ruta entre dos routers?"
    options:
      - "Porque AH cifra la dirección IP de origen impidiendo el enrutamiento BGP."
      - "Porque AH solo soporta el algoritmo obsoleto DES de 56 bits."
      - "Porque AH autentica también campos de la cabecera IP externa (IP origen/destino), invalidando el ICV si un router intermedio aplica NAT."
      - "Porque AH requiere puertos UDP efímeros mayores a 50000."
    answer: 2
    explain: "Al autenticar la cabecera IP externa inmutable, cualquier traducción de dirección o puerto realizada por NAT invalida la verificación de integridad de AH."
  - q: "¿Qué diferencia fundamental distingue a IPsec en modo Túnel respecto al modo Transporte?"
    options:
      - "El modo Transporte cifra únicamente tramas Ethernet de Capa 2."
      - "El modo Túnel encapsula el paquete IP completo dentro de una nueva cabecera IP externa, ocultando las IPs privadas originales."
      - "El modo Transporte solo funciona con IKEv1 Aggressive Mode."
      - "El modo Túnel no utiliza ESP ni asociaciones de seguridad."
    answer: 1
    explain: "En VPNs Site-to-Site entre gateways se usa modo Túnel para encapsular paquetes privados dentro de una cabecera IP pública entre ambos peers."
---
## Para qué sirve este tema

En seguridad de redes (`CCNA Security 210-260 IINS 1.3`), configurar un comando VPN sin comprender qué primitiva criptográfica protege cada propiedad conduce a túneles vulnerables o incompatibles entre fabricantes. Cada sesión VPN, acceso SSH o certificado TLS combina cuatro pilares matemáticos complementarios: **confidencialidad**, **integridad**, **autenticación** y **no repudio**. Esta lección desglosa cómo trabajan juntos los algoritmos simétricos, asimétricos, funciones hash, Diffie-Hellman e IPsec en escenarios reales de Cisco IOS.

## Criptografía Simétrica vs. Asimétrica

La diferencia estructural entre ambos modelos radica en cuántas claves intervienen y qué coste computacional requieren:

- **Criptografía Simétrica (clave secreta compartida):** tanto el emisor como el receptor utilizan la **misma clave secreta** para cifrar y descifrar. Su velocidad en hardware (especialmente con instrucciones **AES-NI**) la convierte en la única opción viable para cifrar tráfico de red continuo.
  - **DES (56 bits) y 3DES (112/168 bits efectivos):** considerados obsoletos; DES se rompe por fuerza bruta en horas y 3DES sufre ataques de bloques pequeños (*Sweet32*) además de ser lento.
  - **AES (128, 192 y 256 bits):** estándar industrial vigente. En modo **CBC** exige un HMAC externo para integridad; en modo **AES-GCM (AEAD)** ofrece cifrado autenticado en un solo paso, reduciendo latencia y errores de implementación.
- **Criptografía Asimétrica (par de claves pública/privada):** cada entidad posee una **clave pública** distribuible libremente y una **clave privada** secreta. Lo cifrado con la clave pública solo se descifra con la privada (confidencialidad), mientras que lo firmado con la clave privada se verifica con la pública (autenticación y no repudio).
  - **RSA (2048–4096 bits):** ampliamente compatible en SSH, certificados X.509 e IPsec, aunque con claves largas y mayor carga de CPU.
  - **ECDSA / ECDH (Curvas Elípticas P-256, P-384):** proporciona equivalencia criptográfica de 128 bits con claves de apenas 256 bits, acelerando dispositivos móviles, firewalls NGFW e IKEv2 moderno.

| Propiedad | Simétrica (AES-GCM / AES-CBC) | Asimétrica (RSA / ECDSA) | Hash + HMAC (SHA-256) | Diffie-Hellman (DH14 / ECDH19) |
| :--- | :--- | :--- | :--- | :--- |
| **Objetivo principal** | Confidencialidad masiva de datos | Autenticación, firmas digitales, acuerdo inicial | Integridad y verificación de alteraciones | Acuerdo de secreto compartido sobre canal inseguro |
| **Número de claves** | 1 clave compartida | 2 claves (pública y privada) | 0 (hash puro) / 1 secreta (HMAC) | Claves efímeras matemáticas por sesión |
| **Velocidad relativa** | Muy alta (hardware line-rate) | Baja (100x–1000x más lenta) | Muy alta | Media-baja (solo en negociación Fase 1 / PFS) |
| **Algoritmos obsoletos** | DES, 3DES, RC4 | RSA < 2048 bits, DSA 1024 | MD5, SHA-1 | DH Group 1 (768b), Group 2 (1024b), Group 5 |

## Funciones Hash, HMAC y Firmas Digitales

Una **función hash criptográfica** (`SHA-256`, `SHA-384`, `SHA-512`) transforma una entrada de longitud arbitraria en un resumen (*digest*) de longitud fija (256 bits en SHA-256). Sus tres requisitos son: ser **unidireccional** (preimagen imposible), **determinista** y **resistente a colisiones** (dos entradas distintas no producen el mismo hash).

Sin embargo, un hash sin clave no protege contra un atacante *Man-in-the-Middle* que modifique el mensaje y recalcule el hash. Para resolverlo se emplea **HMAC (*Hash-based Message Authentication Code*)**, que mezcla el mensaje con una clave secreta compartida antes de aplicar SHA-256 (`HMAC-SHA-256`), garantizando **integridad + autenticación de origen**. Cuando el hash se cifra además con la clave privada de un emisor mediante PKI X.509 obtenemos una **firma digital**, la cual añade **no repudio**: terceros pueden verificar con el certificado público que únicamente el poseedor de la clave privada generó ese documento o handshake IKE.

## Intercambio Diffie-Hellman (DH) y Perfect Forward Secrecy (PFS)

¿Cómo acuerdan dos routers separados por Internet una clave simétrica AES sin enviarla jamás por el cable? Mediante **Diffie-Hellman (DH)** o su variante sobre curvas elípticas (**ECDH**). Cada extremo combina un parámetro público del grupo DH con un secreto privado efímero y envía únicamente su valor público resultante; al operar matemáticamente el valor recibido con su propio secreto privado, ambos derivan exactamente la misma clave compartida sin que un observador pasivo pueda reconstruirla.

En Cisco IOS y ASAv debes evitar grupos inferiores a 2048 bits:
- **DH Group 14:** módulo primo de 2048 bits (mínimo aceptable en entornos clásicos).
- **DH Group 19 / 20 (ECP-256 / ECP-384):** curvas elípticas recomendadas para IKEv2 de alto rendimiento.
- **PFS (*Perfect Forward Secrecy*):** obliga a ejecutar un nuevo intercambio DH independiente en la Fase 2 (Child SA) para que, incluso si la clave de Fase 1 se viera comprometida en el futuro, el atacante no pueda descifrar capturas históricas del túnel.

## IPsec: AH vs. ESP, Modo Transporte vs. Túnel e IKEv1 vs. IKEv2

La arquitectura IPsec ofrece dos protocolos de encapsulación de datos:
- **AH (*Authentication Header*, Protocolo IP `51`):** provee integridad y autenticación incluso sobre la cabecera IP externa, pero **no cifra** los datos y se rompe al atravesar NAT/PAT.
- **ESP (*Encapsulating Security Payload*, Protocolo IP `50`):** provee **cifrado (confidencialidad)**, integridad y autenticación de origen sobre el payload IPsec. Es el estándar universal en VPNs empresariales, compatible con **NAT-Traversal (UDP `4500`)**.

Respecto al modo de encapsulación:
- **Modo Transporte:** conserva la cabecera IP original e inserta la cabecera ESP justo detrás, protegiendo solo la carga útil L4+. Se usa entre dos hosts finales o dentro de túneles **GRE over IPsec** donde GRE ya creó la cabecera externa.
- **Modo Túnel (por defecto en Site-to-Site):** encapsula el paquete IP privado completo dentro de ESP y antepone una **nueva cabecera IP externa** con las IPs públicas de los gateways VPN.

En cuanto al plano de control, **IKEv1** negociaba en 6 paquetes (*Main Mode*) o 3 paquetes vulnerables (*Aggressive Mode*, que exponía hashes PSK) más 3 de *Quick Mode*. **IKEv2 (RFC 7296)** unifica el arranque en **4 mensajes** (`IKE_SA_INIT` + `IKE_AUTH`), detecta NAT-T de forma nativa, integra *Dead Peer Detection (DPD)* fiable y soporta autenticación asimétrica (certificado en el gateway y PSK/EAP en clientes).

```text
! Ejemplo de configuración Cisco IOS con primitives criptográficas modernas
crypto isakmp policy 10
 encr aes 256
 hash sha256
 authentication pre-share
 group 14
 lifetime 86400
!
crypto ipsec transform-set TS-AES256-SHA256 esp-aes 256 esp-sha256-hmac
 mode tunnel
!
crypto map CMAP-VPN 10 ipsec-isakmp
 set peer 203.0.113.2
 set transform-set TS-AES256-SHA256
 set pfs group14
 match address ACL-VPN-CORP
!
! Verificación de algoritmos negociados en Fase 1 y Fase 2
R1# show crypto isakmp sa detail
R1# show crypto ipsec sa
```

## Errores comunes

- **Usar MD5, SHA-1, DES o DH Group 2 por compatibilidad rápida:** deja los túneles expuestos a colisiones y ataques de precomputación offline; exige mínimo AES-128/256, SHA-256 y DH 14/19.
- **Confundir cifrado asimétrico con intercambio de claves:** RSA o ECDSA autentican identidades, mientras que ECDH/DH acuerda la clave de sesión efímera que luego usará AES.
- **Desplegar AH esperando atravesar un router con PAT/NAT:** AH protege la IP de origen externa; cualquier traducción de direcciones invalidará el ICV y descartará los paquetes en el extremo remoto.
- **Olvidar configurar `mode tunnel` frente a `mode transport` en GRE over IPsec:** usar `mode tunnel` sobre GRE añade 20 bytes extra innecesarios de cabecera IP redundante y reduce el MTU efectivo.

## Checklist antes de avanzar

- [ ] Diferencio cuándo aplicar cifrado simétrico (AES-GCM/CBC) frente a asimétrico (RSA/ECDSA).
- [ ] Explico por qué HMAC-SHA-256 autentica integridad con clave mientras SHA-256 solo verifica alteraciones accidentales.
- [ ] Selecciono grupos Diffie-Hellman seguros (`group 14`, `19`, `20`) y habilito PFS en Fase 2.
- [ ] Distingo protocolo ESP (`IP 50`) vs AH (`IP 51`), Modo Túnel vs Modo Transporte e IKEv1 vs IKEv2.
