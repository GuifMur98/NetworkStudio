# -*- coding: utf-8 -*-
r"""
Lecciones del Módulo 5 (Seguridad) y Módulo 6 (Automatización)
Total 7 lecciones completas con teoría técnica profunda, tablas Cisco IOS, errores y quizzes.
"""

LESSONS_M5 = [
    {
        "filename": "01-amenazas-vulnerabilidades-mitigacion.md",
        "content": """---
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
                   /                \
      (Solo usuarios autorizados   (Los datos son auténticos
         pueden leer los datos)      y no han sido alterados)
                 /                    \
     [ Disponibilidad ] <=======> [ Integridad ]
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

## Errores comunes

- **Confiar en 'service password-encryption' para proteger secretos críticos**: El cifrado Tipo 7 de Cisco es extremadamente débil; existen cientos de herramientas en línea capaces de descifrarlo en milisegundos. Para la contraseña de enable debe utilizarse **`enable secret`** (hash unidireccional).
- **Usar Banners amigables como "Bienvenido al Router Corporativo"**: En términos legales y forenses, un banner de bienvenida puede ser interpretado como una invitación de acceso en litigios judiciales. El banner debe advertir expresamente de prohibición y monitoreo.

## Checklist antes de avanzar

- [ ] Comprendo la tríada CIA (Confidencialidad, Integridad y Disponibilidad).
- [ ] Conozco las diferencias entre Phishing, DoS/DDoS, MitM y ataques de fuerza bruta.
- [ ] Sé cómo configurar `enable secret` con algoritmos robustos y `service password-encryption`.
- [ ] Sé aplicar `login block-for` y `security passwords min-length`.
"""
    },
    {
        "filename": "02-listas-de-control-de-acceso-acl.md",
        "content": """---
title: "Listas de Control de Acceso (ACL): Estándar y Extendidas"
order: 2
duration: 50
objectives:
  - "Comprender la lógica de filtrado de paquetes de capa 3 y 4 de las ACLs de Cisco IOS."
  - "Diferenciar entre ACLs estándar (filtran solo por IP origen) y ACLs extendidas (filtran por IP origen/destino, protocolo y puertos)."
  - "Configurar ACLs numeradas y nombradas, aplicarlas en interfaces (in/out) y dominar la regla del Implicit Deny Any."
examTopics: ["5.6", "5.6.a", "5.6.b", "5.6.c"]
lab: "lab-20-acl-extendida"
quiz:
  - q: "¿Cuál es la regla de oro para la ubicación de ACLs Estándar y Extendidas en una topología de red según las mejores prácticas de Cisco?"
    options:
      - "ACLs Estándar lo más cerca posible del DESTINO; ACLs Extendidas lo más cerca posible del ORIGEN."
      - "ACLs Estándar lo más cerca del ORIGEN; ACLs Extendidas lo más cerca del DESTINO."
      - "Ambas deben ubicarse exclusivamente en los switches de capa de acceso."
      - "Deben colocarse siempre en el router de salida a Internet."
    answer: 0
    explain: "Las ACLs estándar filtran solo por IP de origen; si se colocan cerca del origen pueden bloquear el acceso a recursos legítimos. Las ACLs extendidas filtran por destino y puerto, por lo que deben colocarse cerca del origen para no desperdiciar ancho de banda en la red."
  - q: "¿Qué sucede al final de toda lista de control de acceso en Cisco IOS si un paquete no coincide con ninguna de las sentencias permitidas?"
    options:
      - "Es descartado silenciosamente por el 'deny ip any any' implícito al final de la lista."
      - "Es aceptado automáticamente por defecto."
      - "Es enviado a la interfaz Loopback0 para inspección."
      - "Genera una alerta de correo electrónico al administrador."
    answer: 0
    explain: "Toda ACL en Cisco IOS contiene una sentencia invisible al final: un descarte implícito (Implicit Deny). Si un paquete no hace 'match' con ninguna regla explícita, se descarta."
  - q: "¿Cuál es el rango numérico reservado para las ACLs IPv4 Extendidas tradicionales?"
    options:
      - "100 a 199 y 2000 a 2699"
      - "1 a 99 y 1300 a 1999"
      - "1000 a 1999"
      - "300 a 399"
    answer: 0
    explain: "Las ACLs estándar usan los rangos 1-99 y 1300-1999. Las ACLs extendidas usan los rangos 100-199 y 2000-2699."
  - q: "¿Qué palabra clave en una ACL extendida permite el tráfico de respuesta TCP establecido iniciado por hosts internos?"
    options:
      - "established"
      - "return-traffic"
      - "ack-only"
      - "reply-permit"
    answer: 0
    explain: "La palabra clave 'established' en una regla TCP verifica si los bits ACK o RST están activados en el encabezado TCP, lo que indica que el paquete pertenece a una conexión ya establecida previamente."
---

## Para qué sirve este tema

Las **Listas de Control de Acceso (ACL - Access Control Lists)** son el mecanismo fundamental de filtrado de tráfico en routers y switches multicapa Cisco. Operan como un firewall de paquetes sin estado (*stateless*), examinando las cabeceras de **capa 3 (IP origen y destino)** y **capa 4 (TCP, UDP, puertos de aplicación como HTTP 80, HTTPS 443, SSH 22)** para decidir si un paquete debe ser reenviado (`permit`) o descartado (`deny`).

## ACLs Estándar vs ACLs Extendidas

| Característica | ACL Estándar | ACL Extendida |
|---|---|---|
| **Criterios de filtrado** | **Únicamente la dirección IP de origen**. | **IP origen, IP destino, Protocolo (TCP/UDP/ICMP/IP) y Puertos de Capa 4**. |
| **Rango numerado clásico** | `1 – 99` y `1300 – 1999` | `100 – 199` y `2000 – 2699` |
| **Sintaxis nombrada** | `ip access-list standard <NOMBRE>` | `ip access-list extended <NOMBRE>` |
| **Regla de ubicación recomendada** | **Lo más cerca posible del DESTINO** (para evitar bloquear destinos legítimos). | **Lo más cerca posible del ORIGEN** (para no consumir ancho de banda inútilmente en la red). |

```text
               [ Origen ] ===================== Red WAN =====================> [ Destino ]
                   |                                                                |
                   v                                                                v
         [ ACL Extendida AQUÍ ]                                           [ ACL Estándar AQUÍ ]
  (Filtra con precisión de puerto y destino                         (Filtra solo por IP de origen;
   antes de cruzar la WAN)                                           si se pone antes, bloquea todo)
```

## Reglas de Procesamiento de una ACL

1. **Evaluación de arriba a abajo**: El router compara el paquete secuencialmente línea por línea.
2. **First Match (Primera coincidencia)**: En cuanto una regla coincide con el paquete, el router ejecuta la acción (`permit` o `deny`) y **detiene la evaluación** inmediatamente.
3. **Implicit Deny Any (Descarte implícito final)**: Si el paquete no coincide con ninguna de las líneas de la ACL, cae en la regla invisible final `deny any` y es descartado. **Toda ACL requiere al menos una sentencia permit**, o de lo contrario bloqueará el 100% del tráfico.

## Configuración de ACLs en Cisco IOS

### 1. ACL Estándar Nombrada
Permitir únicamente al host del administrador (`192.168.10.50`) acceder a la red de servidores `10.0.0.0/24`:

```cisco
Router(config)# ip access-list standard FILTRO_ADMIN
Router(config-std-nacl)# permit host 192.168.10.50
Router(config-std-nacl)# deny any

! Aplicar en la interfaz más cercana al destino (salida hacia servidores)
Router(config)# interface GigabitEthernet0/0/1
Router(config-if)# ip access-group FILTRO_ADMIN out
```

### 2. ACL Extendida Nombrada (Casos Reales)
Escenario: La LAN de ventas (`192.168.20.0/24`) solo puede navegar a páginas Web (HTTP 80 y HTTPS 443) y resolver DNS en el servidor `8.8.8.8`. Todo lo demás debe bloquearse.

```cisco
Router(config)# ip access-list extended REGLAS_VENTAS
! Regla 1: Permitir consultas DNS al servidor 8.8.8.8 por UDP 53
Router(config-ext-nacl)# permit udp 192.168.20.0 0.0.0.255 host 8.8.8.8 eq 53

! Regla 2: Permitir navegación web HTTP (puerto 80) hacia cualquier destino
Router(config-ext-nacl)# permit tcp 192.168.20.0 0.0.0.255 any eq 80

! Regla 3: Permitir navegación segura HTTPS (puerto 443) hacia cualquier destino
Router(config-ext-nacl)# permit tcp 192.168.20.0 0.0.0.255 any eq 443

! Regla 4: Denegar explícitamente y registrar en log cualquier otro intento
Router(config-ext-nacl)# deny ip any any log

! Aplicar lo más cerca del origen (tráfico entrante a la interfaz LAN)
Router(config)# interface GigabitEthernet0/0/0
Router(config-if)# ip access-group REGLAS_VENTAS in
```

### Operadores de Puerto en ACLs Extendidas:
- `eq <puerto>`: Igual a (Equal). Ej. `eq 22`, `eq www`, `eq 443`.
- `neq <puerto>`: No igual a (Not equal).
- `lt <puerto>`: Menor que (Less than).
- `gt <puerto>`: Mayor que (Greater than).
- `range <inicio> <fin>`: Rango inclusivo. Ej. `range 1024 65535`.

## Verificación y Edición con Números de Secuencia

En las versiones modernas de Cisco IOS, las ACLs se organizan mediante números de secuencia (10, 20, 30...), lo que permite insertar o borrar reglas intermedias sin necesidad de borrar y reescribir toda la lista:

```cisco
Router# show access-lists
Extended IP access list REGLAS_VENTAS
    10 permit udp 192.168.20.0 0.0.0.255 host 8.8.8.8 eq domain (124 matches)
    20 permit tcp 192.168.20.0 0.0.0.255 any eq www (450 matches)
    30 permit tcp 192.168.20.0 0.0.0.255 any eq 443 (1890 matches)
    40 deny ip any any log (35 matches)

! Para insertar una nueva regla entre la línea 10 y la 20:
Router(config)# ip access-list extended REGLAS_VENTAS
Router(config-ext-nacl)# 15 permit icmp 192.168.20.0 0.0.0.255 any echo
```

## Errores comunes

- **Confundir la dirección IN vs OUT en la interfaz**:
  - `in`: Los paquetes son filtrados apenas entran a la interfaz del router, **antes** de consultar la tabla de enrutamiento.
  - `out`: Los paquetes entran al router, se enrutan y se filtran **justo antes** de ser transmitidos por el cable de la interfaz de salida.
- **Olvidar el descarte implícito (Implicit Deny)**: Si creas una ACL con solo `deny host 192.168.1.5` y la aplicas a la interfaz, bloquearás a ese host pero **también a todos los demás hosts de la empresa**, porque todo paquete no mencionado cae en el descarte implícito. Siempre debes incluir un `permit ip any any` si tu objetivo era bloquear solo a un host puntual.

## Checklist antes de avanzar

- [ ] Conozco las reglas de ubicación de ACLs Estándar (cerca del destino) y Extendidas (cerca del origen).
- [ ] Entiendo el principio de First Match y el Implicit Deny Any.
- [ ] Sé cómo usar la máscara wildcard en las sentencias de ACL.
- [ ] Sé cómo insertar reglas intermedias utilizando números de secuencia.
- [ ] Entiendo la diferencia entre `access-group in` y `access-group out`.
"""
    },
    {
        "filename": "03-seguridad-capa-2-port-security-dhcp-arp.md",
        "content": """---
title: "Seguridad de Capa 2: Port Security, DHCP Snooping y Dynamic ARP Inspection (DAI)"
order: 3
duration: 50
objectives:
  - "Mitigar ataques de saturación de tabla MAC (MAC Flooding) implementando Port Security en switches Cisco."
  - "Diferenciar los modos de violación de Port Security: Protect, Restrict y Shutdown."
  - "Prevenir ataques de servidores DHCP no autorizados mediante DHCP Snooping e interfaces Trust/Untrusted."
  - "Impedir ataques de suplantación ARP (ARP Poisoning / Spoofing) mediante Dynamic ARP Inspection (DAI)."
examTopics: ["5.7", "5.8"]
lab: "lab-21-port-security"
quiz:
  - q: "¿Cuál es el modo de violación predeterminado en Port Security si no se especifica ninguno?"
    options:
      - "Shutdown (apaga el puerto y lo coloca en estado err-disabled)"
      - "Protect (descarta silenciosamente el tráfico sin generar alertas)"
      - "Restrict (descarta el tráfico y genera un mensaje Syslog / Trap SNMP)"
      - "Warning (permite el tráfico pero envía un correo al administrador)"
    answer: 0
    explain: "Por defecto, el modo de violación es Shutdown: la interfaz se apaga de inmediato, pasa a estado 'err-disabled' y el LED del puerto se torna ámbar."
  - q: "¿Qué comando permite que un switch aprenda dinámicamente las direcciones MAC de los dispositivos conectados y las guarde en la running-config como si fueran estáticas?"
    options:
      - "switchport port-security mac-address sticky"
      - "switchport port-security dynamic-save"
      - "switchport mac-learn permanent"
      - "mac-address-table auto-commit"
    answer: 0
    explain: "La opción 'sticky' convierte las direcciones MAC aprendidas dinámicamente en entradas seguras almacenadas en la memoria volátil running-config."
  - q: "¿En qué tipo de puertos deben configurarse como 'trusted' (confiables) las características de DHCP Snooping y Dynamic ARP Inspection?"
    options:
      - "Únicamente en los puertos ascendentes (uplinks) hacia routers, servidores legítimos y otros switches de la infraestructura."
      - "En todos los puertos de acceso donde se conectan usuarios y laptops."
      - "En los puertos apagados administrativamente."
      - "En interfaces Loopback virtuales."
    answer: 0
    explain: "Los puertos de cara a los usuarios finales deben ser 'untrusted' para interceptar peticiones y respuestas; solo los uplinks hacia la infraestructura de red legítima deben ser 'trusted'."
  - q: "¿Qué estructura de datos utiliza Dynamic ARP Inspection (DAI) para verificar si una respuesta ARP no solicitada es legítima o un ataque de ARP Poisoning?"
    options:
      - "La tabla de enlaces DHCP Snooping Binding Database."
      - "La tabla de enrutamiento OSPF."
      - "El archivo vlan.dat."
      - "La caché DNS de Windows."
    answer: 0
    explain: "DAI inspecciona cada paquete ARP en puertos no confiables y compara la IP y MAC con las entradas registradas previamente en la tabla de DHCP Snooping."
---

## Para qué sirve este tema

Los switches de capa 2 son dispositivos basados en la confianza ciega: aprenden direcciones MAC de origen a partir de cualquier trama que entra por un puerto y actualizan su tabla CAM (Content Addressable Memory). Esta inocencia nativa hace que la capa de acceso sea vulnerable a ataques catastróficos si no se implementan medidas de protección activas:
1. **Ataques de saturación MAC (MAC Flooding)**: El atacante inunda el switch con miles de direcciones MAC falsas por segundo hasta desbordar la tabla CAM y forzar al switch a actuar como un simple HUB, enviando todo el tráfico confidencial por todos los puertos (Fail-Open).
2. **Servidores DHCP falsos (Rogue DHCP)**: Un atacante entrega gateways y servidores DNS falsos para interceptar todo el tráfico (MitM).
3. **Envenenamiento ARP (ARP Poisoning / Spoofing)**: El atacante emite respuestas ARP falsas para asociar la IP del Default Gateway con su propia dirección MAC.

## 1. Port Security

**Port Security** limita el número de direcciones MAC válidas permitidas en un puerto de switch de acceso.

### Modos de Violación de Port Security:

| Modo de Violación | Descarta tráfico no autorizado | Incrementa contador de violación | Envía mensaje Syslog / SNMP Trap | Apaga el puerto (`err-disabled`) |
|---|---|---|---|---|
| **Protect** | **Sí** | No | No | No |
| **Restrict** | **Sí** | **Sí** | **Sí** | No |
| **Shutdown** (Default) | **Sí** | **Sí** | **Sí** | **Sí (Pasa a err-disabled)** |

### Configuración en Cisco IOS:
```cisco
Switch(config)# interface GigabitEthernet0/1
Switch(config-if)# switchport mode access
Switch(config-if)# switchport port-security
Switch(config-if)# switchport port-security maximum 2
Switch(config-if)# switchport port-security violation restrict
Switch(config-if)# switchport port-security mac-address sticky
```

### Recuperación de puertos en `err-disabled`:
Si un puerto pasa a estado `err-disabled` debido a una violación en modo Shutdown:
```cisco
Switch(config)# interface GigabitEthernet0/1
Switch(config-if)# shutdown
Switch(config-if)# no shutdown
```
*(O de forma automatizada mediante `errdisable recovery cause psecure-violation` y `errdisable recovery interval 300`)*.

## 2. DHCP Snooping

**DHCP Snooping** es un mecanismo de capa 2 que actúa como un firewall entre los clientes DHCP no confiables y los servidores DHCP legítimos.

```text
[ Servidor DHCP Legítimo ]                                [ Atacante (Rogue DHCP) ]
           |                                                          |
           v                                                          v
    [ Puerto TRUSTED ]                                     [ Puerto UNTRUSTED ]
           |                                                          |
     +-----+----------------- Switch Cisco ---------------------------+-----+
                                   |
                          [ Puerto UNTRUSTED ]
                                   |
                                   v
                             [ PC Cliente ]
```

- **Puertos de Confianza (Trusted Ports)**: Pueden enviar y recibir cualquier mensaje DHCP (incluyendo ofertas `DHCPOFFER` y acuses `DHCPACK`). Se configuran en uplinks y enlaces al servidor real.
- **Puertos No Confiables (Untrusted Ports)**: Solo pueden emitir peticiones de clientes (`DHCPDISCOVER`, `DHCPREQUEST`). **Si entra un DHCPOFFER por un puerto untrusted, el switch lo descarta de inmediato y deshabilita el puerto**.
- **DHCP Snooping Binding Table**: El switch analiza las conversaciones DORA legítimas y construye una tabla con: `MAC Address`, `IP Address`, `Lease Time`, `VLAN` e `Interface`. Esta base de datos es la base de la seguridad para DAI e IP Source Guard.

### Configuración de DHCP Snooping:
```cisco
Switch(config)# ip dhcp snooping
Switch(config)# ip dhcp snooping vlan 10,20
Switch(config)# no ip dhcp snooping information option   ! Evita problemas con Option 82 si el router no lo soporta

! Configurar uplink hacia el router/servidor como confiable
Switch(config)# interface GigabitEthernet0/24
Switch(config-if)# ip dhcp snooping trust
```

## 3. Dynamic ARP Inspection (DAI)

El protocolo ARP no tiene autenticación: si una PC dice "Yo soy la IP 192.168.1.1 y mi MAC es aa:bb:cc...", todos los hosts y switches le creen. Esto permite ataques de intermediario (*Man-in-the-Middle*).

**Dynamic ARP Inspection (DAI)** intercepta todas las peticiones y respuestas ARP en puertos no confiables y las compara contra la **tabla de DHCP Snooping**:
- Si la combinación `IP-MAC` coincide con el registro legítimo, el paquete ARP es reenviado.
- Si un host intenta reclamar una IP que no le fue entregada por DHCP, el paquete ARP es **descartado de inmediato** y se genera una alerta.

### Configuración de DAI:
```cisco
! Requiere que DHCP Snooping esté habilitado previamente en la misma VLAN
Switch(config)# ip arp inspection vlan 10,20

! El uplink hacia el router se configura como confiable
Switch(config)# interface GigabitEthernet0/24
Switch(config-if)# ip arp inspection trust
```

## Comandos de Verificación Clave

```cisco
Switch# show port-security interface GigabitEthernet0/1
Switch# show port-security address
Switch# show ip dhcp snooping
Switch# show ip dhcp snooping binding
Switch# show ip arp inspection
Switch# show ip arp inspection statistics
```

## Errores comunes

- **Olvidar configurar 'switchport mode access' antes de 'switchport port-security'**: En Cisco IOS, Port Security solo puede activarse en interfaces explícitamente configuradas en modo acceso o troncal; si el puerto está en modo dinámico por defecto (DTP), el comando será rechazado.
- **No configurar 'trust' en los enlaces troncales / uplinks**: Si olvidas marcar el enlace hacia el router con `ip dhcp snooping trust` e `ip arp inspection trust`, el switch bloqueará las respuestas legítimas del servidor DHCP y el router no podrá responder a las peticiones ARP de los usuarios, dejando a toda la VLAN sin red.

## Checklist antes de avanzar

- [ ] Conozco los 3 modos de violación de Port Security: Protect, Restrict y Shutdown.
- [ ] Entiendo cómo opera la opción `mac-address sticky`.
- [ ] Sé cómo DHCP Snooping bloquea servidores Rogue y genera la Binding Database.
- [ ] Comprendo cómo Dynamic ARP Inspection (DAI) erradica el ARP Poisoning.
- [ ] Sé identificar qué puertos deben ser `trusted` y cuáles `untrusted`.
"""
    },
    {
        "filename": "04-gestion-segura-ssh-aaa-vpn.md",
        "content": """---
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
"""
    }
]

LESSONS_M6 = [
    {
        "filename": "01-arquitecturas-sdn-controladores-dna.md",
        "content": """---
title: "Redes definidas por software (SDN) y Cisco DNA Center"
order: 1
duration: 45
objectives:
  - "Diferenciar los tres planos de red tradicionales: Plano de Datos, Plano de Control y Plano de Gestión."
  - "Comprender la arquitectura de Redes Definidas por Software (SDN) y la separación del plano de control hacia controladores centralizados."
  - "Identificar las APIs Northbound (REST) y Southbound (OpenFlow, NETCONF, RESTCONF) y el rol de Cisco DNA Center / Catalyst Center."
examTopics: ["6.1", "6.2", "6.3"]
quiz:
  - q: "¿En qué plano de la arquitectura de red reside la lógica que toma decisiones de cómo se reenviarán los paquetes (como los protocolos de enrutamiento OSPF, EIGRP o STP)?"
    options:
      - "Plano de Control (Control Plane)"
      - "Plano de Datos (Data Plane / Forwarding Plane)"
      - "Plano de Gestión (Management Plane)"
      - "Plano de Aplicación"
    answer: 0
    explain: "El Plano de Control es el 'cerebro' de la red: decide las rutas y caminos mediante protocolos de enrutamiento y STP. El Plano de Datos solo ejecuta el reenvío físico de las tramas."
  - q: "¿Qué tipo de API comunica al Controlador SDN centralizado con los dispositivos físicos de infraestructura (routers, switches, APs) situados debajo de él?"
    options:
      - "Southbound APIs (Hacia el sur)"
      - "Northbound APIs (Hacia el norte)"
      - "Eastbound APIs"
      - "Frontside APIs"
    answer: 0
    explain: "Las Southbound APIs (como NETCONF, RESTCONF, OpenFlow o SNMP) miran 'hacia el sur' para comunicarse desde el controlador hacia la infraestructura física de red."
  - q: "¿Cuál es la función principal de las Northbound APIs en una arquitectura SDN?"
    options:
      - "Permitir que aplicaciones externas, scripts de automatización e interfaces de usuario consulten o programen la red a través del controlador."
      - "Conectar cables de fibra óptica entre switches del core."
      - "Actualizar la tabla ARP de las estaciones de trabajo."
      - "Proporcionar energía eléctrica mediante PoE."
    answer: 0
    explain: "Las Northbound APIs (típicamente APIs REST con JSON) miran 'hacia el norte', permitiendo que los desarrolladores y programas de orquestación interactúen con el controlador SDN."
  - q: "¿Cuál es la solución de controlador SDN empresarial de Cisco para redes de campus y sucursales (Cisco Digital Network Architecture)?"
    options:
      - "Cisco DNA Center (actualmente Cisco Catalyst Center)"
      - "Cisco ACI (Application Centric Infrastructure para Data Center)"
      - "Cisco SD-WAN vManage"
      - "Cisco Packet Tracer"
    answer: 0
    explain: "Cisco DNA Center (ahora Catalyst Center) es el controlador SDN insignia para redes empresariales de campus (Cisco DNA / SD-Access). Cisco ACI se orienta a Data Centers y vManage a redes SD-WAN."
---

## Para qué sirve este tema

Durante más de 30 años, las redes informáticas operaron bajo un modelo **descentralizado y distribuido**: cada switch y router individual poseía su propio "cerebro" (plano de control), requiriendo que los administradores configuraran manualmente dispositivo por dispositivo a través de la CLI. 

La revolución de las **Redes Definidas por Software (SDN - Software-Defined Networking)** separa el plano de control de los equipos físicos y lo centraliza en un software especializado denominado **Controlador SDN**. Esto permite programar, monitorear y automatizar redes corporativas completas en segundos mediante código y APIs.

## Los Tres Planos de Red

```text
[ Plano de Gestión (Management Plane) ] ---> SSH, Telnet, HTTPS, SNMP, Syslog (Acceso administrativo)
[ Plano de Control (Control Plane) ]     ---> OSPF, EIGRP, BGP, STP, ARP, LACP (Toma de decisiones)
[ Plano de Datos (Data Plane / FIB) ]    ---> Conmutación en hardware ASIC/TCAM a velocidad de cable
```

1. **Plano de Datos (Data Plane / Forwarding Plane)**: Es el "músculo" del equipo. Su única tarea es procesar las cabeceras de los paquetes entrantes, consultar la tabla FIB/MAC y conmutar el paquete hacia la interfaz de salida a velocidad de línea mediante chips especializados (**ASICs**).
2. **Plano de Control (Control Plane)**: Es el "cerebro". Ejecuta los protocolos de enrutamiento (OSPF, BGP) y árbol de expansión (STP) para poblar la tabla de rutas (RIB) y construir la tabla FIB que luego utilizará el plano de datos.
3. **Plano de Gestión (Management Plane)**: Es la interfaz a través de la cual los ingenieros humanos o scripts gestionan el dispositivo (conexiones SSH, sesión de consola, llamadas HTTPS o consultas SNMP).

## Arquitectura SDN: Centralización y APIs

En una red SDN, los dispositivos de infraestructura (switches y routers) se despojan de la toma de decisiones complejas del plano de control y se convierten en dispositivos de reenvío optimizados (*Forwarding Devices*). El plano de control se traslada a una entidad central: el **Controlador SDN**.

```text
       [ Aplicaciones de Negocio / Scripts Python / Dashboards Web ]
                                   │
                     ▲             ▼  Northbound APIs (REST / JSON)
       ══════════════════════════════════════════════════════════════
                      [ CONTROLADOR SDN CENTRALIZADO ]
                     (Cisco DNA Center / Cisco Catalyst Center)
       ══════════════════════════════════════════════════════════════
                     ▲             ▼  Southbound APIs (NETCONF, RESTCONF, OpenFlow)
                                   │
              ┌────────────────────┼────────────────────┐
              ▼                    ▼                    ▼
       [ Switch Acceso ]    [ Switch Distribución ] [ Router WAN ]
         (Data Plane)         (Data Plane)           (Data Plane)
```

### Tipos de APIs en SDN:
- **Northbound APIs (Hacia el Norte)**: Comunican al controlador con el mundo superior: herramientas de orquestación, scripts de Python, sistemas de tickets (ServiceNow) o portales web. Casi universalmente implementadas como **APIs REST** con intercambio de datos en formato **JSON**.
- **Southbound APIs (Hacia el Sur)**: Comunican al controlador con los dispositivos físicos subordinados. Ejemplos:
  - **OpenFlow**: Primer estándar abierto de SDN (IETF/ONF).
  - **NETCONF (RFC 6241)**: Protocolo basado en RPC y transporte SSH para configurar dispositivos usando modelos de datos **YANG** en XML.
  - **RESTCONF (RFC 8040)**: Versión ligera de NETCONF que opera sobre HTTPS y utiliza JSON o XML para interactuar con modelos YANG.
  - **Cisco OnePK, Telnet/SSH/SNMP**: Empleados por controladores de transición para controlar equipos heredados.

## Controladores SDN de Cisco

Cisco divide su estrategia de controladores según el entorno de red:

1. **Cisco DNA Center (Catalyst Center)**: Diseñado para redes de **Campus empresarial y oficinas**. Es la base de **Cisco SD-Access (Software-Defined Access)**, gestionando switches Catalyst 9000, routers ISR/Catalyst y APs Wi-Fi con políticas basadas en identidades (*Intent-Based Networking*).
2. **Cisco Application Policy Infrastructure Controller (APIC)**: Controlador central para **Data Centers** bajo la arquitectura **Cisco ACI**.
3. **Cisco Catalyst SD-WAN (vManage)**: Controlador para la **Red WAN de sucursales e Internet**, optimizando el enrutamiento dinámico sobre enlaces MPLS, 4G/5G y fibra pública según latencia y costo.

## Overlay vs Underlay en Cisco SD-Access

- **Red Underlay (Subyacente)**: La infraestructura física de cables, switches y routers interconectados típicamente mediante enrutamiento OSPF o IS-IS. Su único objetivo es proveer conectividad IP robusta de capa 3 entre todos los nodos físicos.
- **Red Overlay (Superpuesta)**: Red lógica virtualizada que corre por encima del underlay mediante túneles **VXLAN (Virtual Extensible LAN)** y plano de control **LISP (Locator/ID Separation Protocol)**. Permite transportar cualquier VLAN o política de seguridad de extremo a extremo sin necesidad de reconfigurar los switches intermedios.

## Errores comunes

- **Confundir Northbound APIs con Southbound APIs**: Recuerda la mnemotecnia visual: las aplicaciones y desarrolladores están "arriba" (Norte); los switches y cables están "abajo" (Sur). El controlador está en el centro.
- **Creer que en SDN los paquetes viajan al controlador**: El plano de datos nunca pasa por el controlador. Si un usuario envía un video de 1 GB, el tráfico fluye directamente entre los switches físicos a través de sus ASICs; el controlador solo programa las reglas iniciales de flujo.

## Checklist antes de avanzar

- [ ] Comprendo la diferencia entre Plano de Datos, Plano de Control y Plano de Gestión.
- [ ] Conozco las funciones de las Northbound APIs (REST/JSON) y Southbound APIs (NETCONF/RESTCONF/OpenFlow).
- [ ] Identifico el propósito de Cisco DNA Center (Catalyst Center), Cisco ACI y Cisco SD-WAN.
- [ ] Entiendo los conceptos de red Underlay (física) y red Overlay (túneles lógicos VXLAN).
"""
    },
    {
        "filename": "02-apis-rest-formato-json-postman.md",
        "content": """---
title: "APIs REST, codificación de datos (JSON, XML, YAML) y Postman"
order: 2
duration: 45
objectives:
  - "Comprender los principios arquitectónicos de las APIs RESTful (Stateless, Client-Server, CRUD)."
  - "Dominar los verbos HTTP principales (GET, POST, PUT, PATCH, DELETE) y códigos de estado HTTP."
  - "Interpretar, validar y estructurar datos en formatos JSON, XML y YAML, y probar llamadas con Postman."
examTopics: ["6.4", "6.5"]
quiz:
  - q: "¿Cuál es el método o verbo HTTP utilizado para consultar y solicitar información a una API REST sin alterar el estado del recurso en el servidor?"
    options:
      - "GET"
      - "POST"
      - "PUT"
      - "DELETE"
    answer: 0
    explain: "El verbo GET es de solo lectura (seguro e idempotente) y se utiliza exclusivamente para recuperar datos de un recurso existente."
  - q: "¿Cuál es la diferencia principal entre los verbos HTTP PUT y PATCH al actualizar un recurso en una API REST?"
    options:
      - "PUT reemplaza el recurso completo con el nuevo contenido; PATCH modifica únicamente los campos específicos indicados."
      - "PUT es solo para borrar y PATCH para crear."
      - "PATCH requiere XML y PUT requiere JSON."
      - "PUT solo funciona en servidores Windows."
    answer: 0
    explain: "PUT realiza un reemplazo integral del recurso (si falta un campo, se borra o se resetea a nulo). PATCH realiza una actualización parcial modificando solo los atributos enviados."
  - q: "¿Qué código de estado HTTP devuelve un servidor cuando la petición fue procesada con éxito y se creó un nuevo recurso en la base de datos?"
    options:
      - "201 Created"
      - "200 OK"
      - "404 Not Found"
      - "500 Internal Server Error"
    answer: 0
    explain: "201 Created indica que la solicitud tuvo éxito y provocó la creación de un nuevo recurso (comúnmente tras un método POST)."
  - q: "En la sintaxis JSON, ¿qué símbolo se utiliza para delimitar una lista ordenada de elementos (Array o Arreglo)?"
    options:
      - "Corchetes [ ]"
      - "Llaves { }"
      - "Paréntesis ( )"
      - "Signos de menor y mayor < >"
    answer: 0
    explain: "En JSON, los objetos (colecciones de pares clave-valor) se encierran entre llaves { } y los arreglos o listas ordenadas se encierran entre corchetes [ ]."
---

## Para qué sirve este tema

En la era moderna de la automatización de redes, los ingenieros de red ya no interactúan únicamente con la línea de comandos (CLI) de texto negro y verde. La comunicación entre herramientas de software, controladores SDN (Cisco DNA Center, Meraki, SD-WAN) y routers se realiza mediante **APIs (Application Programming Interfaces)** basadas en la arquitectura web **REST**. Saber cómo consumir una API REST, interpretar respuestas en **JSON** y realizar pruebas con **Postman** es una habilidad obligatoria evaluada en el CCNA 200-301.

## ¿Qué es una API REST?

Una **API REST (Representational State Transfer)** es un estilo arquitectónico que aprovecha los estándares del protocolo **HTTP/HTTPS** para permitir la comunicación entre aplicaciones a través de la red:

- **Client-Server**: Separación estricta entre la interfaz de usuario/cliente y el almacenamiento de datos/servidor.
- **Stateless (Sin Estado)**: Cada solicitud HTTP que envía el cliente debe contener toda la información necesaria para que el servidor la entienda (incluyendo cabeceras de autenticación). El servidor no almacena sesiones en memoria entre peticiones.
- **Direccionamiento URI**: Cada entidad o dato en la red se identifica mediante una dirección web única (*Uniform Resource Identifier - URI*), por ejemplo:
  `https://dnacenter.empresa.com/dna/intent/api/v1/network-device`

## Verbos HTTP y Operaciones CRUD

| Operación CRUD en Base de Datos | Verbo HTTP REST | Propósito | ¿Es Idempotente? |
|---|---|---|---|
| **Create (Crear)** | **POST** | Crea un nuevo recurso (ej. crear una nueva VLAN). | No |
| **Read (Leer)** | **GET** | Consulta y recupera un recurso sin modificarlo. | **Sí** |
| **Update (Actualizar Todo)** | **PUT** | Reemplaza completamente un recurso existente por el nuevo payload enviado. | **Sí** |
| **Update (Actualizar Parcial)** | **PATCH** | Modifica únicamente los atributos específicos indicados (ej. cambiar solo la IP). | No necesariamente |
| **Delete (Eliminar)** | **DELETE** | Elimina permanentemente el recurso del sistema. | **Sí** |

> **Concepto clave: Idempotencia**: Una operación es idempotente si ejecutarla una sola vez produce exactamente el mismo resultado en el servidor que ejecutarla diez veces consecutivas. `GET`, `PUT` y `DELETE` son idempotentes; `POST` no lo es (ejecutar diez POST crea diez elementos duplicados).

## Códigos de Estado HTTP Fundamentales

- **2xx (Éxito)**:
  - `200 OK`: Petición exitosa estándar (típica en GET o PUT).
  - `201 Created`: Recurso creado exitosamente (típica en POST).
  - `204 No Content`: Petición exitosa pero la respuesta no tiene cuerpo (típica en DELETE).
- **3xx (Redirección)**:
  - `301 Moved Permanently`: La URL del recurso cambió permanentemente.
- **4xx (Errores del Cliente)**:
  - `400 Bad Request`: Error de sintaxis en el JSON enviado o parámetros inválidos.
  - `401 Unauthorized`: Falta autenticación o el token/credencial es inválido.
  - `403 Forbidden`: Autenticado correctamente, pero el usuario no tiene permisos suficientes.
  - `404 Not Found`: El recurso o endpoint no existe en el servidor.
- **5xx (Errores del Servidor)**:
  - `500 Internal Server Error`: Fallo interno no controlado en la aplicación o base de datos.
  - `503 Service Unavailable`: Servidor sobrecargado o en mantenimiento.

## Formatos de Serialización de Datos: JSON, XML y YAML

### 1. JSON (JavaScript Object Notation) - El Estándar de la Industria
Es un formato ligero, fácil de leer por humanos y ultrarrápido de procesar por computadoras.
- **Objetos**: Pares clave-valor encerrados entre `{ }`. Las claves **siempre** van entre comillas dobles `"clave"`.
- **Arreglos (Arrays)**: Listas ordenadas encerradas entre `[ ]`.
- **Tipos de datos**: String (`"texto"`), Number (`100`), Boolean (`true`/`false`), Null (`null`).

```json
{
  "hostname": "R1-CORE",
  "interfaces": [
    {
      "name": "GigabitEthernet0/0/0",
      "ip_address": "192.168.1.1",
      "mask": "255.255.255.0",
      "enabled": true
    },
    {
      "name": "GigabitEthernet0/0/1",
      "ip_address": "10.0.0.1",
      "mask": "255.255.255.252",
      "enabled": false
    }
  ],
  "ospf_process": 1
}
```

### 2. XML (Extensible Markup Language)
Utiliza etiquetas de apertura y cierre similares a HTML (`<tag>valor</tag>`). Es más pesado y verboso. Se utiliza en protocolos como NETCONF y SOAP.

```xml
<device>
  <hostname>R1-CORE</hostname>
  <interfaces>
    <interface>
      <name>GigabitEthernet0/0/0</name>
      <enabled>true</enabled>
    </interface>
  </interfaces>
</device>
```

### 3. YAML (YAML Ain't Markup Language)
Diseñado para máxima legibilidad humana. Elimina corchetes y llaves, basando su jerarquía estrictamente en la **indentación de espacios en blanco** (no admite tabuladores). Es el formato predilecto de **Ansible Playbooks**, Docker Compose y Kubernetes.

```yaml
---
hostname: R1-CORE
interfaces:
  - name: GigabitEthernet0/0/0
    ip_address: 192.168.1.1
    enabled: true
  - name: GigabitEthernet0/0/1
    ip_address: 10.0.0.1
    enabled: false
ospf_process: 1
```

## Uso de Postman para Interactuar con APIs

**Postman** es la herramienta gráfica líder mundial para explorar, probar y depurar APIs REST:
1. **Configuración de la URL**: Seleccionar el método (GET, POST...) e ingresar la URL del endpoint.
2. **Headers (Cabeceras)**:
   - `Content-Type: application/json` (Indica al servidor que el cuerpo de la petición va en JSON).
   - `Accept: application/json` (Indica qué formato de respuesta espera recibir el cliente).
   - `Authorization: Bearer <token>` (Envía el token JWT obtenido tras autenticarse).
3. **Body (Cuerpo)**: En solicitudes POST o PUT, se selecciona `raw` -> `JSON` y se escribe el payload con los datos a crear o modificar.

## Errores comunes

- **Usar comillas simples o sin comillas en JSON**: En JSON estándar, tanto las claves como los valores de texto **deben** estar encerrados obligatoriamente entre comillas dobles `"clave": "valor"`. Usar `'clave'` o comas finales sobrantes provoca error `400 Bad Request`.
- **Usar tabulaciones en archivos YAML**: El analizador de YAML rechaza de forma estricta los caracteres de tabulación (`\t`). Solo deben usarse espacios en blanco para la indentación (típicamente 2 espacios).

## Checklist antes de avanzar

- [ ] Comprendo los principios de las APIs REST (Stateless, Client-Server, URIs).
- [ ] Domino los verbos HTTP: GET (leer), POST (crear), PUT (reemplazar), PATCH (modificar parcial), DELETE (borrar).
- [ ] Conozco los códigos de estado HTTP comunes (200, 201, 204, 400, 401, 403, 404, 500).
- [ ] Sé leer y validar sintaxis de JSON, XML y YAML.
"""
    },
    {
        "filename": "03-herramientas-gestion-ansible-puppet-git.md",
        "content": """---
title: "Gestión de configuración: Ansible, Puppet, Chef y control de versiones con Git"
order: 3
duration: 45
objectives:
  - "Diferenciar los modelos de gestión de configuración: Agentless (Ansible) vs Agent-based (Puppet, Chef)."
  - "Comprender la arquitectura y componentes de Ansible: Control Node, Inventario, Playbooks en YAML y módulos."
  - "Dominar los fundamentos de control de versiones con Git (commit, push, pull, branch) para Infraestructura como Código (IaC)."
examTopics: ["6.6", "6.7"]
quiz:
  - q: "¿Cuál es la principal ventaja arquitectónica de Ansible frente a Puppet y Chef en la automatización de redes?"
    options:
      - "Es 'Agentless' (sin agentes): no requiere instalar software en los routers y switches, conectándose vía SSH o APIs nativas."
      - "Utiliza lenguaje Java compilado de alta velocidad."
      - "No requiere dirección IP en los equipos gestionados."
      - "Solo funciona con equipos de la marca Cisco."
    answer: 0
    explain: "Ansible es completamente 'Agentless' (sin agentes instalados en los clientes). El nodo de control se conecta directamente a los routers y switches mediante SSH o APIs HTTPS, eliminando la necesidad de modificar el sistema operativo del switch."
  - q: "¿En qué formato de datos se escriben los archivos de configuración (Playbooks) de Ansible?"
    options:
      - "YAML"
      - "JSON"
      - "XML"
      - "Python binario"
    answer: 0
    explain: "Los Playbooks de Ansible están estructurados en archivos YAML (.yml o .yaml) utilizando indentación de espacios y listas legibles por humanos."
  - q: "¿Cuál de las siguientes herramientas de gestión de configuración utiliza un lenguaje propio (Puppet DSL) y se basa tradicionalmente en un modelo con agente (Puppet Agent) y servidor maestro (Puppet Master)?"
    options:
      - "Puppet"
      - "Ansible"
      - "Postman"
      - "Wireshark"
    answer: 0
    explain: "Puppet utiliza una arquitectura cliente-servidor con agentes instalados en los nodos administrados y declara el estado deseado en archivos denominados Manifests escritos en Puppet DSL (Domain Specific Language)."
  - q: "En el flujo de trabajo de Git, ¿qué comando guarda los cambios preparados en el repositorio local creando un punto de restauración con un mensaje explicativo?"
    options:
      - "git commit -m 'mensaje'"
      - "git push origin main"
      - "git add ."
      - "git clone"
    answer: 0
    explain: "El comando 'git commit' toma los archivos del área de preparación (staging) y los registra formalmente en el historial del repositorio local con un identificador hash SHA-1."
---

## Para qué sirve este tema

Históricamente, los ingenieros de red realizaban copias de seguridad de sus configuraciones copiando archivos de texto a mano en carpetas compartidas o unidades USB. Si un switch fallaba, recuperar su estado era un proceso lento, propenso a errores humanos y sin registro histórico de quién realizó cada cambio.

El paradigma de **Infraestructura como Código (IaC - Infrastructure as Code)** transforma las redes en software: las configuraciones de routers y switches se almacenan como código en repositorios de **Git** y se despliegan automáticamente en cientos de dispositivos en minutos utilizando herramientas de gestión de configuración como **Ansible**, **Puppet** o **Chef**.

## Comparativa de Herramientas de Configuración: Ansible vs Puppet vs Chef

| Característica | Ansible | Puppet | Chef |
|---|---|---|---|
| **Arquitectura de Agente** | **Agentless (Sin agente)**. Se conecta vía SSH o NETCONF/RESTCONF. | **Agent-based (Con agente)** (Puppet Agent instalado en el nodo) o Proxy. | **Agent-based (Con agente)** (Chef Client instalado en el nodo). |
| **Modelo de Comunicación** | **Push (Empuje)**: El nodo de control envía la configuración activamente a los equipos. | **Pull (Tirón)**: El agente instalado en el nodo consulta periódicamente al servidor maestro. | **Pull (Tirón)**: El cliente consulta periódicamente al servidor Chef. |
| **Lenguaje de Configuración** | **YAML** (fácil de leer y aprender). | **Puppet DSL** (lenguaje declarativo propio basado en Ruby). | **Ruby DSL** (código Ruby imperativo). |
| **Nombre de los Archivos** | **Playbooks** | **Manifests** | **Cookbooks / Recipes** |
| **Popularidad en Redes** | **Líder absoluto en redes** debido a que los routers cerrados no permiten instalar agentes externos. | Común en servidores Linux y centros de cómputo. | Común en infraestructura de servidores y nube. |

```text
[ Ansible: Modelo Push sin Agente ]
[ Control Node (Linux) ] ====== SSH / HTTPS ======> [ Cisco Router (Sin software extra) ]
(Envía Playbook YAML)

[ Puppet / Chef: Modelo Pull con Agente ]
[ Servidor Maestro ] <====== Polling periódica ====== [ Servidor Linux con Agente ]
(Almacena Manifests)                                 (El agente descarga su configuración)
```

## Arquitectura de Ansible en Automatización de Redes

Ansible se compone de tres elementos esenciales:

1. **Control Node**: Una máquina Linux o macOS donde está instalado Ansible y Python. (Windows no puede actuar como Control Node nativo, aunque puede usarse WSL).
2. **Inventario (`hosts` o `inventory.ini`)**: Archivo de texto que lista todos los dispositivos gestionados, agrupados por rol o ubicación geográfica:
   ```ini
   [switches_acceso]
   sw1.empresa.com ansible_host=192.168.1.10
   sw2.empresa.com ansible_host=192.168.1.11

   [routers_borde]
   r1.empresa.com ansible_host=203.0.113.1
   ```
3. **Playbooks**: Archivos en formato **YAML** que describen el estado deseado de los equipos mediante una secuencia de tareas organizadas. Cada tarea invoca un **módulo de red** de Cisco (como `cisco.ios.ios_config`, `cisco.ios.ios_command` o `cisco.ios.ios_vlans`).

### Ejemplo de un Playbook de Ansible para Cisco IOS:
```yaml
---
- name: Configurar VLANs corporativas en switches de acceso
  hosts: switches_acceso
  gather_facts: no
  connection: network_cli

  tasks:
    - name: Crear VLAN 10 de Ventas
      cisco.ios.ios_vlans:
        config:
          - vlan_id: 10
            name: VENTAS
            state: active

    - name: Crear VLAN 20 de Ingenieria
      cisco.ios.ios_vlans:
        config:
          - vlan_id: 20
            name: INGENIERIA
            state: active
```

> **Principio de Idempotencia en Ansible**: Si ejecutas este Playbook y la VLAN 10 ya existe con el nombre "VENTAS", Ansible detecta que el switch ya se encuentra en el estado deseado y **no realiza ningún cambio**, reportando `ok` en lugar de `changed`.

## Fundamentos de Control de Versiones con Git

**Git** es el sistema de control de versiones distribuido estándar en la industria. Permite registrar cada modificación en los archivos de configuración, volver a versiones anteriores ante un incidente y trabajar colaborativamente en equipo sin sobreescribir el trabajo ajeno.

```text
[ Directorio de Trabajo ] --( git add )--> [ Área de Preparación (Staging) ] --( git commit )--> [ Repositorio Local (.git) ]
                                                                                                        │
                                                                                                        └──( git push )──> [ Repositorio Remoto (GitHub / GitLab) ]
```

### Comandos de Git Esenciales para el Ingeniero de Redes:

1. `git init`: Inicializa un nuevo repositorio Git local en la carpeta actual.
2. `git clone <URL>`: Descarga una copia completa de un repositorio remoto (de GitHub o GitLab) a la máquina local.
3. `git status`: Muestra qué archivos han sido modificados, agregados o están pendientes de registrarse.
4. `git add <archivo>` (o `git add .`): Mueve los archivos modificados al área de preparación (*Staging Area*).
5. `git commit -m "Mensaje explicativo"`: Guarda de forma permanente una instantánea histórica de los archivos preparados con una descripción clara de los cambios.
6. `git branch <nombre>`: Crea una rama aislada para probar configuraciones sin alterar la rama principal (`main`).
7. `git checkout <rama>` (o `git switch <rama>`): Cambia el espacio de trabajo a la rama especificada.
8. `git merge <rama>`: Fusiona los cambios de una rama probada hacia la rama principal.
9. `git push origin main`: Sube y sincroniza los commits del repositorio local hacia el servidor remoto (GitHub/GitLab).
10. `git pull`: Descarga e integra los últimos cambios del repositorio remoto hacia la máquina local.

## Errores comunes

- **Intentar instalar agentes en routers Cisco cerrados**: Tratar de aplicar Puppet o Chef tradicional a switches o routers de acceso que no tienen sistema operativo Linux abierto. Con routers de red, Ansible es la solución natural por ser completamente *Agentless* sobre SSH.
- **Subir contraseñas o tokens a repositorios públicos de Git**: Hacer `git add` y `git commit` de archivos de inventario o playbooks que contienen contraseñas en texto claro. En Git se deben usar archivos `.gitignore` y herramientas de cifrado como **Ansible Vault** para proteger credenciales sensibles.

## Checklist antes de avanzar

- [ ] Comprendo la diferencia entre herramientas Agentless (Ansible) y Agent-based (Puppet, Chef).
- [ ] Conozco los componentes de Ansible: Control Node, Inventario, Playbooks en YAML y módulos.
- [ ] Entiendo qué significa la propiedad de Idempotencia.
- [ ] Domino el flujo básico de Git: `add`, `commit`, `push`, `pull` y `branch`.
"""
    }
]
