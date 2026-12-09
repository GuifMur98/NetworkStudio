---
title: "Conceptos de seguridad: Amenazas, vulnerabilidades y mitigaciones"
order: 1
duration: 40
objectives:
  - "Comprender la tríada CIA (Confidencialidad, Integridad y Disponibilidad) en el diseño de seguridad de redes."
  - "Identificar los vectores de ataque comunes: Malware, Phishing, DoS/DDoS, Spoofing, Man-in-the-Middle y ataques de Fuerza Bruta."
  - "Aplicar las mejores prácticas de endurecimiento (Hardening) de dispositivos de red Cisco y políticas de contraseñas."
examTopics: ["5.1", "5.2", "5.3"]
quiz:
  - q: "¿Cuáles son los tres pilares de la tríada de seguridad de la información conocida como CIA?"
    options:
      - "Confidencialidad, Integridad y Disponibilidad (Availability)"
      - "Cifrado, Identificación y Autenticación"
      - "Control, Inspección y Auditoría"
      - "Conectividad, Interconexión y Aislamiento"
    answer: 0
    explain: "La tríada CIA representa los 3 principios fundamentales: Confidencialidad (evitar accesos no autorizados), Integridad (asegurar que los datos no sean alterados) y Disponibilidad (garantizar el acceso oportuno a los recursos autorizados)."
  - q: "¿Qué técnica de ataque consiste en engañar a los usuarios mediante correos o páginas web falsificadas para robar sus credenciales bancarias o de red?"
    options:
      - "Phishing"
      - "Denegación de Servicio (DoS)"
      - "Ataque de desbordamiento de búfer"
      - "MAC Flooding"
    answer: 0
    explain: "El Phishing es una técnica de ingeniería social en la que el atacante suplanta la identidad de una entidad de confianza para engañar al usuario y obtener contraseñas o datos confidenciales."
  - q: "¿Cuál es el comando en Cisco IOS para cifrar todas las contraseñas en texto claro que aparecen en la running-config con el algoritmo reversible Tipo 7?"
    options:
      - "service password-encryption"
      - "enable secret 9"
      - "crypto key generate rsa"
      - "security passwords encrypt-all"
    answer: 0
    explain: "El comando 'service password-encryption' cifra las contraseñas de las líneas de consola, vty y enable password usando el algoritmo Tipo 7 de Cisco."
  - q: "¿Qué algoritmo hash unidireccional y robusto utiliza el comando 'enable secret' por defecto en las versiones modernas de Cisco IOS?"
    options:
      - "SHA-256 (Algoritmo Tipo 8 / 9 de Cisco)"
      - "Vigenère"
      - "DES de 56 bits"
      - "Cifrado César"
    answer: 0
    explain: "Las versiones modernas de Cisco IOS utilizan hashes criptográficos robustos como PBKDF2/SHA-256 (Tipo 8 y Tipo 9) y MD5 (Tipo 5) para almacenar la contraseña privilegiada en 'enable secret'."
---

## Para qué sirve este tema

La seguridad ya no es un componente opcional o accesorio en las redes de datos; es una disciplina transversal que debe incorporarse desde la fase inicial del diseño (*Security by Design*). Un ingeniero de redes Cisco CCNA debe ser capaz de identificar las amenazas más destructivas, entender las motivaciones y métodos de los atacantes y aplicar técnicas de **Hardening (endurecimiento)** para blindar la infraestructura de enrutamiento y conmutación.

## La Tríada CIA

```text
                  [ Confidencialidad ]
                   /                      (Solo usuarios autorizados   (Los datos son auténticos
         pueden leer los datos)      y no han sido alterados)
                 /                         [ Disponibilidad ] <=======> [ Integridad ]
     (Los servicios y enlaces están
      operativos cuando se necesitan)
```

1. **Confidencialidad**: Garantizada mediante algoritmos de cifrado simétrico y asimétrico (AES-256, RSA) y protocolos seguros (SSH, HTTPS, IPsec).
2. **Integridad**: Garantizada mediante funciones resumen hash unidireccionales (SHA-256, HMAC) para validar que los datos no sufrieron modificaciones en tránsito.
3. **Disponibilidad**: Garantizada mediante arquitecturas redundantes (HSRP, EtherChannel, fuentes de poder duales, enlaces alternos) y mitigación de ataques DoS/DDoS.

## Vectores de Ataque Comunes

| Tipo de Ataque | Mecanismo | Impacto |
|---|---|---|
| **Phishing / Spear Phishing** | Correos electrónicos fraudulentos dirigidos a engañar a empleados. | Robo de contraseñas de dominio e infiltración de ransomware. |
| **Denegación de Servicio (DoS / DDoS)** | Inundación masiva de tráfico falso (SYN Flood, ICMP Flood, Amplificación DNS) desde una botnet. | Saturación del ancho de banda y colapso de servidores y routers. |
| **Man-in-the-Middle (MitM)** | Interceptación silenciosa del tráfico entre dos extremos (mediante ARP Poisoning o Rogue DHCP). | Espionaje de contraseñas no cifradas y robo de sesiones web. |
| **Fuerza Bruta / Diccionario** | Intentos continuos y automatizados de contraseñas contra servicios como SSH o Telnet. | Compromiso del acceso administrativo de los dispositivos. |
| **Ransomware** | Malware que cifra todos los archivos del disco duro y exige un rescate en criptomonedas. | Pérdida total de la operatividad del negocio. |

## Endurecimiento (Hardening) de Dispositivos Cisco

El aseguramiento de un router o switch Cisco requiere aplicar una plantilla estricta de configuración en los planos de administración y control:

```cisco
! 1. Nombre de equipo y contraseña de privilegio robusta (Tipo 8 SHA-256 o Tipo 9 scrypt)
Router(config)# hostname R1-BORDE
R1-BORDE(config)# enable algorithm-type sha256 secret PasswordSuperSegura2026!

! 2. Cifrar contraseñas visibles en la configuración
R1-BORDE(config)# service password-encryption

! 3. Mensaje legal de advertencia (Banner MOTD)
R1-BORDE(config)# banner motd #
*********************************************************************
* ACCESO RESTRINGIDO. SISTEMA PRIVADO MONITOREADO CONSTANTEMENTE.   *
* EL ACCESO NO AUTORIZADO SERA PROCESADO POR LA VIA JUDICIAL.       *
*********************************************************************
#

! 4. Mitigar ataques de fuerza bruta en inicio de sesión (Login Block)
! Si hay 3 intentos fallidos en 60 segundos, bloquea accesos durante 120 segundos
R1-BORDE(config)# login block-for 120 attempts 3 within 60

! 5. Deshabilitar servicios inseguros obsoletos heredados
R1-BORDE(config)# no ip http server
R1-BORDE(config)# no ip http secure-server   ! Si no se usa interfaz gráfica web
R1-BORDE(config)# no ip source-route
R1-BORDE(config)# no cdp run                 ! Desactivar en interfaces de cara a Internet
```

## Políticas de Contraseñas y Gestión de Acceso

- **Longitud mínima**: Establecer al menos 10 caracteres con combinación de mayúsculas, minúsculas, números y símbolos.
  ```cisco
  R1-BORDE(config)# security passwords min-length 10
  ```
- **Tiempo de inactividad (Exec-Timeout)**: Cerrar sesiones de consola y terminal automáticamente si no hay actividad en 5 minutos para evitar que terminales desatendidas queden expuestas.
  ```cisco
  R1-BORDE(config)# line con 0
  R1-BORDE(config-line)# exec-timeout 5 0
  R1-BORDE(config)# line vty 0 4
  R1-BORDE(config-line)# exec-timeout 5 0
  ```

## Taxonomía Ampliada de Amenazas, Vulnerabilidades y Exploits (CCNA 5.1)

El blueprint oficial distingue con precisión entre **amenaza** (*threat*, evento potencial dañino), **vulnerabilidad** (*vulnerability*, debilidad explotable en diseño, configuración o software) y **riesgo** (*risk*, probabilidad e impacto de que la amenaza explote esa vulnerabilidad). Además de Phishing, DoS y Ransomware, el examen evalúa:

- **Ataques de Reconocimiento (*Reconnaissance*):** Enumeración pasiva/activa mediante DNS, Ping Sweeps, escaneos de puertos `nmap` o inspección de cabeceras antes de lanzar un exploit real. Se mitigan ocultando versiones de servicios, aplicando ACLs restrictivas y desplegando sensores IPS.
- **Suplantación (*Spoofing*) y Envenenamiento:** Envío de paquetes falsificando la IP origen (*IP Spoofing*), la MAC origen o respuestas ARP/DNS fraudulentas para desviar flujos hacia un equipo atacante (*On-Path / Man-in-the-Middle*).
- **Vulnerabilidades Web e Inyección (SQLi / XSS):** Explotación de aplicaciones por falta de validación de entradas; aunque operan en capa 7, suelen penetrar la red interna si la DMZ carece de segmentación estricta y firewalls WAF/IPS.
- **Programas de Concienciación (*Security Awareness*), Seguridad Física y MFA:** Controles no técnicos esenciales —control biométrico/tarjetas en racks y salas de servidores, bloqueo de pantallas, gestión de parches, copias de respaldo inmutables offline (**regla 3-2-1**) y autenticación multifactor (**MFA / 2FA** combinando algo que sabes, tienes y eres)— cierran la brecha del factor humano (*Ingeniería Social*).

## El Marco AAA y Verificación del Endurecimiento

Todo acceso administrativo escalable debe apoyarse en **AAA**: **Authentication** (verificar identidad vía TACACS+/RADIUS o base local), **Authorization** (qué comandos o redes tiene permitidos el usuario) y **Accounting** (auditoría de cada comando ejecutado y sesión abierta hacia un servidor central o Syslog).

```cisco
! Verificación de bloqueo contra fuerza bruta y estado de acceso SSH
R1-BORDE# show login
A default login delay of 1 seconds is applied.
Router enabled to watch for login Attacks as:
If more than 3 login failures occur in 60 seconds or less,
logins will be quieted for 120 seconds.

R1-BORDE# show ip ssh
SSH Enabled - version 2.0
Authentication methods:publickey,keyboard-interactive,password
Authentication timeout: 60 secs; Authentication retries: 3
```

## Errores comunes

- **Confiar en 'service password-encryption' para proteger secretos críticos**: El cifrado Tipo 7 de Cisco es extremadamente débil; existen cientos de herramientas en línea capaces de descifrarlo en milisegundos. Para la contraseña de enable debe utilizarse **`enable secret`** (hash unidireccional).
- **Usar Banners amigables como "Bienvenido al Router Corporativo"**: En términos legales y forenses, un banner de bienvenida puede ser interpretado como una invitación de acceso en litigios judiciales. El banner debe advertir expresamente de prohibición y monitoreo.

## Checklist antes de avanzar

- [ ] Comprendo la tríada CIA (Confidencialidad, Integridad y Disponibilidad).
- [ ] Conozco las diferencias entre Phishing, DoS/DDoS, MitM y ataques de fuerza bruta.
- [ ] Sé cómo configurar `enable secret` con algoritmos robustos y `service password-encryption`.
- [ ] Sé aplicar `login block-for` y `security passwords min-length`.
