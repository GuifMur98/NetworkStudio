---
title: "AAA Real y NAC 802.1X / MAB con FreeRADIUS y TACACS+"
order: 8
duration: 45
objectives:
  - "Desplegar un servidor AAA real con FreeRADIUS (UDP 1812/1813) y TACACS+ (TCP 49) sobre Linux."
  - "Configurar Cisco IOS para autenticación/autorización/accounting (AAA) de administradores por TACACS+ con fallback local."
  - "Comprender el flujo EAPoL (Supplicant, Authenticator Switch, Authentication Server RADIUS) en IEEE 802.1X y MAB."
examTopics: ["AAA", "FreeRADIUS", "TACACS+", "802.1X"]
lab: "sec-27-freeradius-tacacs-aaa-real"
quiz:
  - q: "¿Qué protocolo cifra únicamente la contraseña en el paquete Access-Request, a diferencia de otro protocolo que cifra todo el cuerpo del paquete?"
    options:
      - "RADIUS (UDP 1812/1813) cifra solo la contraseña; TACACS+ (TCP 49) cifra el cuerpo completo del paquete y separa Auth/Authz/Acct"
      - "TACACS+ usa UDP sin cifrado"
      - "RADIUS cifra toda la cabecera IP"
      - "Ambos usan TCP puerto 22"
    answer: 0
    explain: "TACACS+ es ideal para administración de equipos por granularidad de autorización por comando; RADIUS es el estándar para acceso de red 802.1X/Wi-Fi."
  - q: "¿Qué significa MAB (MAC Authentication Bypass) en puertos de acceso empresarial?"
    options:
      - "Un mecanismo de respaldo en el switch para dispositivos sin suplicante 802.1X (impresoras/teléfonos IoT) que autentica su dirección MAC ante RADIUS"
      - "Un ataque de suplantación ARP"
      - "Un protocolo de ruteo multicast"
      - "Desactivar todas las VLANs"
    answer: 0
    explain: "Cuando un endpoint no responde a tramas EAPoL, el switch toma su MAC origen y la envía como credenciales al servidor RADIUS."
  - q: "En Cisco IOS, si se configura `aaa authentication login VTY group tacacs+ local`, ¿cuándo se consulta la base de datos local del router?"
    options:
      - "Únicamente si ningún servidor TACACS+ responde (inaccesible/timeout), nunca cuando TACACS+ rechaza credenciales inválidas"
      - "Cada vez que un usuario falla la contraseña en TACACS+"
      - "Antes de contactar al servidor TACACS+"
      - "Solo durante el arranque ROMMON"
    answer: 0
    explain: "Es regla dorada de AAA Cisco: el método `local` de respaldo solo entra en acción ante `ERROR` de comunicación, no ante `FAIL` de usuario."
  - q: "¿Qué puertos UDP estándar utiliza FreeRADIUS para Autenticación y Accounting respectivamente?"
    options:
      - "UDP 1812 (Auth) y UDP 1813 (Acct)"
      - "TCP 49 y TCP 50"
      - "UDP 1645 y TCP 80 solamente"
      - "UDP 53 y UDP 67"
    answer: 0
    explain: "El estándar IETF asigna 1812/UDP para autenticación/autorización y 1813/UDP para registros de contabilidad."
---
## AAA Corporativo: TACACS+ vs RADIUS en el Mundo Real
Un diseño seguro nunca usa contraseñas locales compartidas sin auditoría individual.
- **TACACS+ (TCP/49):** Orientado a **administración de dispositivos**. Permite controlar comando a comando qué puede ejecutar un operador (`privilege level` o comando permitido) y registrar exactamente quién escribió `reload` o `no ip route`.
- **RADIUS (UDP/1812-1813):** Orientado a **acceso de usuarios y endpoints (802.1X, WPA2/3 Enterprise, VPN)**.

## Configuración TACACS+ en Cisco IOS
```text
aaa new-model
tacacs server TAC-SRV
 address ipv4 10.10.20.50
 key SecretoTacacs2026
aaa authentication login ADMIN-AUTH group tacacs+ local
aaa authorization exec ADMIN-AUTH group tacacs+ local
aaa accounting commands 15 default start-stop group tacacs+
line vty 0 4
 login authentication ADMIN-AUTH
```

## Flujo IEEE 802.1X y MAB en Capa 2
En un switch con `dot1x system-auth-control`:
1. **Supplicant (PC/Linux)** <-> tramas **EAPoL** (L2, sin IP todavía) <-> **Authenticator (Switch IOS)**.
2. El switch encapsula el reto EAP dentro de **RADIUS** hacia **FreeRADIUS**.
3. Si el dispositivo es una cámara o impresora que ignora EAPoL tras el timeout, `authentication order dot1x mab` dispara **MAB**, validando su dirección MAC contra FreeRADIUS y asignando dinámicamente la **VLAN** correcta.
