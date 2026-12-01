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

Un dispositivo de red sin endurecimiento es la puerta de entrada preferida de cualquier atacante lateral. Este tema integra **AAA centralizado**, **Hardening de plano de control** y los fundamentos criptográficos de **VPNs IPsec** evaluados en el dominio 5.0 de Seguridad.

## 1. Arquitectura AAA (Authentication, Authorization, Accounting)

```cisco
! Activar modelo AAA y definir servidor TACACS+ con respaldo local
aaa new-model

tacacs server ISE_PRIMARY
 address ipv4 10.10.99.10
 key ClaveTacacsSuperSegura2026

aaa group server tacacs+ GRP_TACACS
 server name ISE_PRIMARY

aaa authentication login VTY_AUTH group GRP_TACACS local
aaa authorization exec default group GRP_TACACS local
aaa accounting exec default start-stop group GRP_TACACS

line vty 0 4
 login authentication VTY_AUTH
 transport input ssh
```

## 2. Checklist Esencial de Hardening Cisco IOS

```cisco
! 1. Cifrado de contraseñas y algoritmo fuerte
enable secret AdminSecret#2026
service password-encryption
security passwords min-length 10

! 2. Protección contra fuerza bruta SSH
ip ssh version 2
ip ssh time-out 60
ip ssh authentication-retries 3
login block-for 120 attempts 3 within 60

! 3. Desactivar servicios inseguros o innecesarios
no ip http server
no ip http secure-server
no cdp run
no ip source-route

! 4. Banner legal de disuasión
banner motd ^ACCESO RESTRINGIDO UNICAMENTE A PERSONAL AUTORIZADO.^
```

## 3. Fundamentos VPN IPsec Sitio a Sitio

- **Modo Transporte**: Cifra únicamente el payload L4/L7 manteniendo la cabecera IP original (común cuando se protege GRE sobre IPsec).
- **Modo Túnel**: Encapsula y cifra **todo el paquete IP original** dentro de una nueva cabecera IP pública entre los gateways VPN (estándar en VPNs Site-to-Site).
- **IKE (Internet Key Exchange)**: Negocia llaves maestras efímeras con Diffie-Hellman (UDP `500`, o `4500` cuando atraviesa NAT-T).
- **ESP (IP 50)**: Cifra los datos con **AES-256** e integridad **SHA-256 / SHA-512**.

## 4. Comandos de Verificación de Seguridad y VPN

```cisco
! Auditar sesiones activas y estado de servidores AAA
Router# show aaa sessions
Router# test aaa group GRP_TACACS netadmin Prueba123 legacy

! Comprobar túneles IKE Fase 1 e IPsec Fase 2
Router# show crypto isakmp sa
Router# show crypto ipsec sa
```
