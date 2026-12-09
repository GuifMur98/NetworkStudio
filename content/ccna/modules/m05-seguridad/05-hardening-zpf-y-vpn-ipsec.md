---
title: "Hardening IOS, TACACS+/RADIUS AAA, ZPF y VPNs IPsec"
order: 5
duration: 50
objectives:
  - "Implementar autenticación centralizada AAA (TACACS+ y RADIUS) con respaldo local en Cisco IOS (Topic 5.2 / 5.3)."
  - "Aplicar medidas de endurecimiento (Hardening): cifrado de contraseñas, banners legales, bloqueo de fuerza bruta SSH y desactivación de servicios heredados."
  - "Comprender la arquitectura de túneles VPN IPsec sitio a sitio (IKEv1/IKEv2, ESP, Tunnel vs Transport) y firewalls Zone-Based (Topic 5.5)."
examTopics: ["5.2", "5.3", "5.5", "5.8"]
lab: "lab-32-aaa-tacacs-hardening-ios"
quiz:
  - q: "¿Cuál es la diferencia fundamental de seguridad y transporte entre TACACS+ y RADIUS?"
    options:
      - "TACACS+ usa TCP puerto 49, cifra todo el paquete completo y separa Autenticación, Autorización y Contabilidad; RADIUS usa UDP 1812/1813, cifra solo la contraseña y combina autenticación con autorización."
      - "RADIUS usa TCP 49 y cifra todo el payload; TACACS+ usa UDP 1812."
      - "Ambos protocolos envían las contraseñas en texto plano."
      - "TACACS+ es exclusivo para redes inalámbricas Wi-Fi."
    answer: 0
    explain: "Por su cifrado completo y autorización granular comando por comando, TACACS+ es el estándar preferido para administración de dispositivos de red (CLI); RADIUS destaca para acceso de usuarios (VPN/Wi-Fi 802.1X)."
  - q: "¿Qué comando en Cisco IOS protege el login frente a ataques de fuerza bruta bloqueando temporalmente nuevos intentos tras varios fallos?"
    options:
      - "login block-for 120 attempts 3 within 60"
      - "service password-encryption"
      - "ip access-class block"
      - "enable secret level 15"
    answer: 0
    explain: "'login block-for <seg> attempts <n> within <seg>' activa el modo Quiet-Mode ante ataques de fuerza bruta en Telnet/SSH."
  - q: "¿Qué protocolo del conjunto IPsec se encarga de cifrar y autenticar el payload completo del paquete IP en túneles sitio a sitio?"
    options:
      - "ESP (Encapsulating Security Payload — IP Protocolo 50)"
      - "AH (Authentication Header — IP Protocolo 51)"
      - "GRE (IP Protocolo 47)"
      - "L2TP (UDP 1701)"
    answer: 0
    explain: "AH ofrece únicamente integridad y autenticación sin cifrado; ESP proporciona confidencialidad (AES), integridad (SHA) y autenticación."
  - q: "¿Qué función cumple incluir ', local' al final de una lista de métodos AAA ('aaa authentication login default group TACACS_SERVERS local')?"
    options:
      - "Proporciona un método de respaldo usando la base de datos local del router únicamente si todos los servidores TACACS+ están inalcanzables."
      - "Obliga al usuario a autenticarse dos veces seguidas."
      - "Ignora siempre al servidor TACACS+ y usa el usuario local primero."
      - "Deshabilita el acceso por puerto de consola."
    answer: 0
    explain: "En AAA las listas de métodos se evalúan en orden de izquierda a derecha: el método 'local' solo se consulta si el servidor TACACS+ no responde (timeout), no si rechaza credenciales incorrectas."
---

## Para qué sirve este tema

Un dispositivo de red sin endurecimiento es la puerta de entrada preferida para cualquier movimiento lateral dentro de la infraestructura. Este tema integra el control de acceso administrativo centralizado mediante **AAA (TACACS+ y RADIUS)**, el **Hardening del plano de gestión y control** de Cisco IOS, el filtrado con estado mediante **Zone-Based Policy Firewall (ZPF)** y los fundamentos criptográficos de **VPNs IPsec sitio a sitio** evaluados en el dominio 5.0 de Seguridad.

## 1. Arquitectura AAA: TACACS+ frente a RADIUS

El modelo **AAA (Authentication, Authorization, Accounting)** reemplaza cuentas locales dispersas por políticas centralizadas en servidores como Cisco ISE o FreeRADIUS. Aunque ambos protocolos centralizan credenciales, sus diferencias arquitectónicas determinan dónde se usa cada uno:

| Característica | TACACS+ | RADIUS |
| :--- | :--- | :--- |
| **Estándar** | Cisco (RFC 8907 informativo) | Estándar abierto IETF |
| **Transporte / Puerto** | **TCP 49** | **UDP 1812** (Auth) / **1813** (Acct) |
| **Cifrado del paquete** | **Todo el cuerpo del paquete** (payload completo) | Solo el atributo de contraseña (el resto va en claro) |
| **Separación AAA** | Autenticación, Autorización y Contabilidad independientes | Combina Autenticación y Autorización en un intercambio |
| **Caso de uso ideal** | **Administración de equipos (CLI)** con control por comando | **Acceso de usuarios finales** (Wi-Fi 802.1X, VPN, NAC) |

```cisco
! Activar modelo AAA y definir servidor TACACS+ con respaldo local
R1(config)# aaa new-model

R1(config)# tacacs server ISE_PRIMARY
R1(config-server-tacacs)# address ipv4 10.10.99.10
R1(config-server-tacacs)# key ClaveTacacsSuperSegura2026
R1(config-server-tacacs)# exit

R1(config)# aaa group server tacacs+ GRP_TACACS
R1(config-sg-tacacs+)# server name ISE_PRIMARY
R1(config-sg-tacacs+)# exit

! Evalua GRP_TACACS primero; solo recurre a 'local' si TACACS+ no responde (timeout)
R1(config)# aaa authentication login VTY_AUTH group GRP_TACACS local
R1(config)# aaa authorization exec default group GRP_TACACS local
R1(config)# aaa accounting exec default start-stop group GRP_TACACS

R1(config)# line vty 0 4
R1(config-line)# login authentication VTY_AUTH
R1(config-line)# transport input ssh
```

## 2. Hardening Esencial del Plano de Gestión y Control en Cisco IOS

Endurecer un router implica aplicar el principio de mínimo privilegio: usar algoritmos hash fuertes (`enable secret` con `scrypt` Type 9 o MD5 Type 5 frente al débil cifrado reversible Type 7 de `service password-encryption`), forzar **SSHv2** con claves RSA de al menos 2048 bits, mitigar ataques de fuerza bruta con `login block-for` y apagar servicios heredados sin uso.

```cisco
! 1. Cifrado de contraseñas y longitud mínima obligatoria
R1(config)# enable secret AdminSecret#2026
R1(config)# service password-encryption
R1(config)# security passwords min-length 10

! 2. Protección SSHv2 y bloqueo temporal ante fuerza bruta (Quiet-Mode)
R1(config)# ip domain-name empresa.local
R1(config)# crypto key generate rsa modulus 2048
R1(config)# ip ssh version 2
R1(config)# ip ssh time-out 60
R1(config)# ip ssh authentication-retries 3
R1(config)# login block-for 120 attempts 3 within 60

! 3. Desactivar servicios inseguros o fugas de información (CDP/HTTP/Source-Route)
R1(config)# no ip http server
R1(config)# no ip http secure-server
R1(config)# no cdp run
R1(config)# no ip source-route

! 4. Banner legal de disuasión antes de autenticar
R1(config)# banner motd ^ACCESO RESTRINGIDO UNICAMENTE A PERSONAL AUTORIZADO.^
```

## 3. Zone-Based Policy Firewall (ZPF) y Fundamentos VPN IPsec

A diferencia de las ACL clásicas sin estado (*stateless*), **Zone-Based Policy Firewall (ZPF)** agrupa interfaces en zonas lógicas (`LAN`, `WAN`, `DMZ`) y aplica políticas entre pares de zonas (`zone-pair`) usando **MQC** (`class-map` + `policy-map`). Por defecto, todo el tráfico entre zonas distintas es **bloqueado** a menos que exista un `zone-pair` con acción **`inspect`** (inspección con estado que permite el retorno automático), **`pass`** (permite en un solo sentido) o **`drop`**. El tráfico destinado al propio router pertenece a la zona implícita **`self`**.

```cisco
R1(config)# zone security ZONA_LAN
R1(config)# zone security ZONA_WAN
R1(config)# class-map type inspect match-any CM_WEB_DNS
R1(config-cmap)# match protocol http
R1(config-cmap)# match protocol https
R1(config-cmap)# match protocol dns
R1(config)# policy-map type inspect PM_LAN_A_WAN
R1(config-pmap)# class type inspect CM_WEB_DNS
R1(config-pmap-c)# inspect
R1(config)# zone-pair security ZP_LAN_WAN source ZONA_LAN destination ZONA_WAN
R1(config-sec-zone-pair)# service-policy type inspect PM_LAN_A_WAN
```

Por su parte, las **VPN IPsec sitio a sitio** protegen el tráfico sobre redes públicas mediante dos fases:
- **Fase 1 — IKEv1 / IKEv2 (UDP 500 o UDP 4500 con NAT-T):** Autentica los gateways pares (PSK o certificados PKI) e intercambia claves simétricas mediante **Diffie-Hellman** para crear un túnel de control seguro (**ISAKMP SA**).
- **Fase 2 — IPsec SA:** Negocia la protección del tráfico de usuario usando **ESP (IP Protocolo 50)** para cifrar con **AES-256** y autenticar integridad con **SHA-256** (a diferencia de **AH — IP 51**, que no cifra el payload).
- **Modo Túnel vs Modo Transporte:** El **Modo Túnel** (estándar en Site-to-Site) encapsula y cifra todo el paquete IP original dentro de una nueva cabecera IP pública; el **Modo Transporte** solo cifra el payload L4/L7 conservando la cabecera IP original (común para proteger túneles GRE sobre IPsec).

## 4. Comandos de Verificación de Seguridad y VPN

```cisco
! Auditar sesiones activas, servidores AAA y estado de bloqueo por fuerza bruta
R1# show aaa sessions
R1# show login
R1# test aaa group GRP_TACACS netadmin Prueba123 legacy

! Comprobar zonas ZPF y túneles IKE Fase 1 e IPsec Fase 2
R1# show policy-map type inspect zone-pair sessions
R1# show crypto isakmp sa
R1# show crypto ipsec sa
```

## Errores comunes

- **Quedarse bloqueado fuera del equipo al probar `aaa new-model`**: Si se configura `aaa authentication login default` sin incluir `local` al final y el servidor TACACS+ aún no es alcanzable, incluso el acceso por consola puede quedar bloqueado. Conviene usar listas nombradas (`VTY_AUTH`) o mantener consola con respaldo local probado.
- **Mezclar interfaces dentro y fuera de zonas en ZPF**: Un paquete no puede transitar entre una interfaz miembro de una zona (`ZONA_LAN`) y otra interfaz que no pertenezca a ninguna zona.
- **Confundir AH (IP 51) con ESP (IP 50) o Modo Transporte con Modo Túnel**: AH no ofrece confidencialidad (cifrado) y falla al atravesar NAT porque autentica la cabecera IP externa.

## Checklist antes de avanzar

- [ ] Diferencio TACACS+ (TCP 49, cifrado completo, CLI) frente a RADIUS (UDP 1812/1813, acceso de usuarios).
- [ ] Aplico el hardening básico IOS (`enable secret`, SSHv2, `login block-for`, `no ip http server`).
- [ ] Comprendo cómo `zone-pair` e `inspect` operan en Zone-Based Policy Firewall.
- [ ] Distingo IKE Fase 1, IPsec Fase 2, ESP vs AH y Modo Túnel vs Modo Transporte.
