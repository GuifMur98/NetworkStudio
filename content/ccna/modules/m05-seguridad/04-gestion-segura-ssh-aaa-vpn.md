---
title: "Gestión segura: SSH, modelo AAA y fundamentos de VPN"
order: 4
duration: 45
objectives:
  - "Configurar acceso remoto seguro por SSHv2 (Secure Shell) reemplazando al inseguro Telnet."
  - "Comprender la arquitectura del modelo AAA (Authentication, Authorization, Accounting) y protocolos TACACS+ vs RADIUS."
  - "Analizar los conceptos de redes privadas virtuales (VPN): túneles IPsec, VPNs de acceso remoto y VPNs sitio a sitio."
examTopics: ["5.4", "5.5"]
lab: "lab-22-acceso-remoto-ssh"
quiz:
  - q: "¿Por qué el protocolo Telnet (puerto TCP 23) está estrictamente prohibido en redes corporativas modernas?"
    options:
      - "Porque transmite todo el tráfico (incluyendo nombres de usuario y contraseñas) en texto claro sin ningún cifrado."
      - "Porque consume demasiado ancho de banda comparado con SSH."
      - "Porque es incompatible con direccionamiento IPv6."
      - "Porque no permite ejecutar comandos con privilegios de enable."
    answer: 0
    explain: "Telnet envía todos los datos en texto plano. Cualquier atacante con Wireshark en la misma red de tránsito puede capturar las credenciales administrativas de inmediato."
  - q: "¿Cuáles son los 3 pasos obligatorios en Cisco IOS antes de generar las llaves criptográficas RSA para SSH con 'crypto key generate rsa'?"
    options:
      - "Configurar un nombre de host (hostname), un nombre de dominio (ip domain-name) y un usuario local con secret."
      - "Configurar una dirección IPv6, activar OSPF y encender NTP."
      - "Habilitar Telnet, reiniciar el router y guardar en la NVRAM."
      - "Asignar una dirección MAC estática en la interfaz de consola."
    answer: 0
    explain: "El generador de llaves RSA de Cisco IOS utiliza el Fully Qualified Domain Name (FQDN) compuesto por 'hostname.domain-name' para nombrar la llave criptográfica pública/privada."
  - q: "¿Cuál es la diferencia principal entre los protocolos AAA TACACS+ y RADIUS?"
    options:
      - "TACACS+ separa Autenticación y Autorización y cifra todo el paquete; RADIUS combina autenticación/autorización y solo cifra la contraseña."
      - "RADIUS es propietario de Cisco y TACACS+ es un estándar abierto."
      - "TACACS+ usa UDP y RADIUS usa TCP."
      - "RADIUS solo sirve para conexiones inalámbricas Wi-Fi."
    answer: 0
    explain: "TACACS+ (Cisco, TCP 49) separa completamente la autenticación de la autorización (permitiendo autorizar comando por comando) y cifra todo el cuerpo del paquete. RADIUS (IETF, UDP 1812/1813) solo cifra el campo de contraseña."
  - q: "¿Cuáles son los dos modos de operación principales del protocolo IPsec?"
    options:
      - "Modo Transporte (Transport Mode) y Modo Túnel (Tunnel Mode)"
      - "Modo Simétrico y Modo Asimétrico"
      - "Modo Local y Modo Remoto"
      - "Modo Cifrado y Modo Abierto"
    answer: 0
    explain: "En Modo Transporte, IPsec cifra únicamente la carga útil (payload) preservando la cabecera IP original. En Modo Túnel, cifra el paquete original completo e inserta una nueva cabecera IP externa (ideal para VPNs sitio a sitio)."
---

## Para qué sirve este tema

La administración remota de la infraestructura de red debe realizarse bajo las garantías más estrictas de seguridad. El uso de protocolos heredados como **Telnet (TCP 23)** es inaceptable porque envía las credenciales en texto plano por el cable. En su lugar, se implementa **SSHv2 (TCP 22)** con llaves criptográficas robustas. 

Además, en redes con decenas de administradores, no es escalable configurar usuarios locales en cada equipo; se implementa el modelo **AAA** centralizado con servidores **TACACS+** o **RADIUS** (como Cisco ISE), y se interconectan sedes remotas y teletrabajadores mediante túneles seguros **VPN (IPsec / SSL)**.

## 1. Configuración de Acceso Remoto Seguro con SSHv2

```text
[ Cliente SSH / PuTTY ] ===== Canal Cifrado TCP 22 (SSHv2 / AES) =====> [ Router Cisco ]
```

### Procedimiento Paso a Paso en Cisco IOS:
```cisco
! 1. Asignar un hostname único (no usar 'Router' por defecto)
Router(config)# hostname R1-SEDE

! 2. Definir un dominio IP para formar el FQDN del equipo
R1-SEDE(config)# ip domain-name empresa.com

! 3. Crear usuario local con nivel de privilegios 15 y contraseña cifrada con secret
R1-SEDE(config)# username admin privilege 15 secret ClaveAdminUltra2026!

! 4. Generar el par de llaves RSA (se recomienda un módulo mínimo de 2048 bits)
R1-SEDE(config)# crypto key generate rsa modulus 2048

! 5. Forzar la versión 2 de SSH (SSHv1 es insegura y vulnerable)
R1-SEDE(config)# ip ssh version 2

! 6. Configurar las líneas virtuales (VTY) para exigir autenticación local y solo SSH
R1-SEDE(config)# line vty 0 4
R1-SEDE(config-line)# login local
R1-SEDE(config-line)# transport input ssh      ! ¡Bloquea Telnet por completo!
R1-SEDE(config-line)# exec-timeout 10 0
```

## 2. El Modelo AAA (Authentication, Authorization, Accounting)

```text
[ Administrador ] ---> [ Router ] ======= Protocolo AAA (TCP 49) ======> [ Servidor Cisco ISE / TACACS+ ]
                         ├── 1. ¿Quién eres tú? (Authentication) --------> Valida usuario y contraseña
                         ├── 2. ¿Qué puedes hacer? (Authorization) ------> ¿Tiene permiso de ejecutar 'reload'?
                         └── 3. ¿Qué hiciste? (Accounting) -------------> Registra: "El usuario admin ejecutó 'config t'"
```

- **Autenticación (Authentication)**: Verifica la identidad de la persona mediante credenciales (usuario, contraseña, token MFA, certificados).
- **Autorización (Authorization)**: Determina a qué comandos y niveles de acceso tiene derecho una vez autenticado (por ejemplo: un operador nivel 1 solo puede ejecutar comandos `show`, mientras que un arquitecto nivel 15 tiene acceso a `config t`).
- **Contabilidad / Auditoría (Accounting)**: Registra exactamente qué comandos introdujo el usuario, a qué hora inició sesión y cuándo se desconectó, guardando un rastro forense inalterable.

### Comparativa: TACACS+ vs RADIUS

| Característica | TACACS+ (Terminal Access Controller Access-Control System) | RADIUS (Remote Authentication Dial-In User Service) |
|---|---|---|
| **Estatus** | Desarrollado por Cisco | Estándar abierto IETF (RFC 2865 / 2866) |
| **Protocolo de Transporte** | **TCP puerto 49** (Confiable) | **UDP puertos 1812/1813** (o 1645/1646) |
| **Cifrado del Paquete** | **Cifra todo el cuerpo del paquete** (máxima privacidad). | **Solo cifra la contraseña**; el usuario y atributos viajan en texto plano. |
| **Separación A/A/A** | **Separa completamente** Autenticación y Autorización. | **Combina** Autenticación y Autorización en una sola respuesta. |
| **Uso Típico** | **Gestión de dispositivos de red** (Switches, Routers, Firewalls con control granular de comandos). | **Control de acceso a la red (NAC)**: Wi-Fi 802.1X, VPNs y autenticación de usuarios finales. |

## 3. Fundamentos de Redes Privadas Virtuales (VPN)

Una **VPN (Virtual Private Network)** crea un túnel privado y cifrado a través de una red pública no confiable como Internet.

```text
[ LAN Sede Central ] === [ Router VPN 1 ] ======== Túnel IPsec Cifrado (Internet) ======== [ Router VPN 2 ] === [ LAN Sucursal ]
192.168.10.0/24                                                                                             192.168.20.0/24
```

### Tipos de VPN:
1. **VPN Sitio a Sitio (Site-to-Site)**: Interconecta redes locales fijas completas de manera transparente (ej. sede central con una sucursal remota). Los usuarios no necesitan software especial; los routers realizan el cifrado y descifrado en los extremos.
2. **VPN de Acceso Remoto (Remote Access)**: Empleada por teletrabajadores para conectarse a la intranet corporativa mediante un cliente de software (como Cisco AnyConnect / Cisco Secure Client) sobre túneles **SSL/TLS (HTTPS TCP 443)** o **IPsec IKEv2**.

### El Marco de Seguridad IPsec:
IPsec es un conjunto abierto de estándares que provee cuatro funciones críticas:
- **Confidencialidad**: Cifrado simétrico robusto mediante **AES (Advanced Encryption Standard)** (128, 192 o 256 bits).
- **Integridad**: Comprobación de que el paquete no fue alterado mediante funciones resumen **SHA-2 (Secure Hash Algorithm)**.
- **Autenticación**: Validación de la identidad del router remoto mediante claves precompartidas (**PSK - Pre-Shared Keys**) o **certificados digitales X.509**.
- **Antirrepetición (Anti-Replay)**: Números de secuencia que evitan que un atacante capture paquetes cifrados válidos y los retransmita para duplicar transacciones.

## Errores comunes

- **Olvidar 'transport input ssh' en las líneas vty**: Si se omiten estas palabras y se deja `transport input all` (o el valor por defecto), las sesiones Telnet siguen abiertas en el puerto 23, anulando el esfuerzo de haber creado SSH.
- **Módulo de llave RSA demasiado corto**: Configurar `crypto key generate rsa` con 512 o 768 bits es inseguro y las versiones modernas de Cisco IOS deshabilitarán SSHv2 automáticamente si el módulo es inferior a 1024 bits. Se debe usar siempre **2048 bits**.

## Checklist antes de avanzar

- [ ] Sé cómo configurar un usuario local, dominio y generar llaves RSA para SSHv2.
- [ ] Entiendo el comando `transport input ssh` en las líneas `line vty`.
- [ ] Conozco los componentes del modelo AAA (Autenticación, Autorización y Auditoría).
- [ ] Domino las diferencias entre TACACS+ (TCP 49, cifra todo) y RADIUS (UDP, cifra solo la clave).
- [ ] Entiendo los pilares de IPsec: Cifrado (AES), Integridad (SHA), Autenticación (PSK/Certificados).
