---
title: "FortiGate 06 · Certificados Digitales, PKI e Inspección Profunda SSL/TLS"
order: 15
category: "Fortinet FortiGate"
description: "Gestión de certificados X.509 en FortiOS: generación de CSR, importación de CAs, SSL Certificate Inspection vs Deep Inspection y prevención de errores HSTS."
readTimeMinutes: 25
---

# Manual Técnico: Certificados e Inspección SSL en FortiGate

## 1. ¿Por qué los Firewalls necesitan Certificados?

Más del 90% del tráfico web moderno viaja cifrado con **TLS 1.2 / TLS 1.3**. Sin inspección criptográfica, módulos clave como Antivirus, IPS, DLP y Web Filtering (URL path completo) quedan ciegos ante amenazas ocultas dentro del túnel HTTPS.

FortiGate ofrece dos modos en un perfil **SSL/SSH Inspection**:
1. **Certificate Inspection**: Lee únicamente el **SNI (Server Name Indication)** del *Client Hello* y el certificado del servidor sin descifrar el payload. No requiere instalar certificados en los clientes.
2. **Deep Inspection (Man-in-the-Middle controlado)**: FortiGate intercepta la conexión TLS, actúa como proxy de confianza firmando un certificado al vuelo para el cliente con su **Subordinate CA**, descifra la carga para inspeccionarla con IPS/AV y la vuelve a cifrar hacia el servidor destino.

---

## 2. Generación de CSR e Importación de Certificados

Para la interfaz de administración HTTPS, VPN SSL o Deep Inspection:

```fortigate
# Verificar certificados instalados en FortiGate
get vpn certificate local detail
get vpn certificate ca detail

# Configurar perfil de inspección profunda con excepciones bancarias y médicas
config firewall ssl-ssh-profile
    edit "DEEP_INSPECTION_CORP"
        config https
            set ports 443
            set status deep-inspection
            set untrusted-ssl-cert allow
        end
        set caname "Fortinet_CA_SSL"
        set exempt-category 31 87
    next
end
```

---

## 3. Despliegue de la CA Raíz y Exenciones Obligatorias

Para evitar advertencias de seguridad (`SEC_ERROR_UNKNOWN_ISSUER`) en navegadores Chrome/Edge/Firefox bajo **Deep Inspection**:
1. Descargar el certificado `Fortinet_CA_SSL.cer` desde el FortiGate (`System > Certificates`).
2. Desplegarlo en el almacén **Trusted Root Certification Authorities** de todos los endpoints mediante GPO (Active Directory) o MDM.
3. **Exenciones críticas**: Eximir categorías de **Banca (Finance)**, **Salud (Health)** y aplicaciones que utilizan **Certificate Pinning** (como clientes de escritorio de Microsoft 365, WhatsApp, actualizaciones de OS).

---

## 4. Verificación en CLI

```fortigate
# Estadísticas del proxy SSL (sesiones cifradas, errores de handshake, caché)
diagnose wad stats ssl

# Verificar sesiones inspeccionadas activas por el proxy WAD
diagnose wad session list
```
