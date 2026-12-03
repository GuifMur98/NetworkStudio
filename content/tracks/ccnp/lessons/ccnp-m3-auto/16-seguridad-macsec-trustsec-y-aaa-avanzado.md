---
title: "Seguridad Infraestructura ENCOR: MACsec (802.1AE), TrustSec SGT y CoPP"
order: 16
duration: 45
objectives:
  - "Comprender el cifrado hop-by-hop de Capa 2 mediante IEEE 802.1AE (MACsec) y MKA."
  - "Diferenciar segmentación basada en grupos de seguridad (TrustSec SGT) y políticas AAA TACACS+ por comandos."
examTopics: ["ENCOR-4.1", "ENCOR-4.2", "ENCOR-4.3"]
lab: "ccnp-48-macsec-y-aaa-tacacs-ios"
quiz:
  - q: "¿En qué capa OSI cifra MACsec (IEEE 802.1AE) el tráfico protegiendo encabezados superiores (IP/TCP/UDP) contra sniffing físico?"
    options:
      - "Capa 2 (Enlace de Datos) salto a salto"
      - "Capa 7 SSL/TLS"
      - "Capa 4 únicamente UDP"
      - "Capa 1 física analógica"
    answer: 0
    explain: "MACsec cifra toda la trama Ethernet tras las direcciones MAC origen/destino usando MKA para negociación de llaves SAK."
  - q: "¿Qué protocolo intercambia y rota las llaves criptográficas de sesión entre dos equipos MACsec?"
    options:
      - "MKA (MACsec Key Agreement Protocol)"
      - "ISAKMP Fase 1"
      - "SNMPv3"
      - "TACACS+"
    answer: 0
    explain: "MKA verifica identidad CAK/CKN y deriva SAK dinámicas para cifrado GCM-AES-128/256."
  - q: "¿Qué identifica un Security Group Tag (SGT) dentro de Cisco TrustSec en lugar de depender exclusivamente de listas ACL basadas en IPs?"
    options:
      - "Un identificador lógico de rol/grupo de 16 bits embebido en la cabecera CMD L2 o transportado por SXP"
      - "Una dirección IPv6 link-local"
      - "El número de VLAN nativa"
      - "El costo OSPF"
    answer: 0
    explain: "SGT etiqueta al usuario o servidor al autenticarse en ISE/802.1X permitiendo matrices SGACL independientes de la IP."
  - q: "¿Qué característica de TACACS+ (TCP 49) frente a RADIUS lo hace preferido para administración de dispositivos de red?"
    options:
      - "Cifra todo el cuerpo del paquete y separa Authentication, Authorization (por comando) y Accounting"
      - "Solo usa UDP 1812 sin cifrar la respuesta"
      - "No soporta accounting"
      - "Usa un único paquete combinado"
    answer: 0
    explain: "TACACS+ cifra el paquete completo sobre TCP 49 y autoriza granularmente cada comando CLI ejecutado."
---
## Defensa de Capa 2 y Plano de Administración CCNP

Además de **CoPP (Control Plane Policing)** y **uRPF**, ENCOR exige dominar:
- **MACsec (IEEE 802.1AE + MKA):** Cifrado lineal en Capa 2 entre switches (`MKA` con PSK o EAP-TLS) en ASICs modernos.
- **Cisco TrustSec (SGT + SGACL + SXP):** Desacopla las reglas de acceso de las direcciones IP, propagando etiquetas de grupo desde Cisco ISE.
- **AAA Granular TACACS+:** Control por niveles de privilegio (`aaa authorization commands 15 default group tacacs+ local`) y auditoría completa (`aaa accounting commands 15`).
