---
title: "Seguridad de Infraestructura: Zero-Trust, AAA (TACACS+/RADIUS) y Hardening"
order: 1
duration: 45
objectives:
  - "Aplicar separación de planos (Management, Control, Data) y principio de mínimo privilegio en dispositivos de red."
  - "Implementar listas AAA con TACACS+ (TCP 49) y respaldo local seguro sin bloquear acceso ante fallos."
  - "Endurecer routers y switches deshabilitando vectores legacy y activando Role-Based CLI / Syslog."
examTopics: ["SEC-1.1", "SEC-1.2"]
lab: "sec-02-aaa"
quiz:
  - q: "¿Qué puerto y qué nivel de cifrado emplea TACACS+ frente a RADIUS?"
    options:
      - "TCP 49 cifrando el paquete completo; RADIUS usa UDP 1812/1813 cifrando solo el atributo de contraseña"
      - "UDP 49 sin cifrado; RADIUS usa TCP 443"
      - "Ambos cifran todo sobre UDP 500"
      - "TACACS+ usa ICMP"
    answer: 0
    explain: "TACACS+ cifra cabecera/payload completo sobre TCP 49 y separa Autenticación, Autorización y Accounting, ideal para gestión administrativa de equipos."
  - q: "En Cisco IOS, ¿cuál es el orden correcto para probar AAA en líneas VTY sin quedar bloqueado fuera del puerto consola físico?"
    options:
      - "Definir una lista nombrada aplicada solo a VTY con respaldo 'local', dejando 'aaa authentication login default none' o consola separada hasta verificar"
      - "Aplicar default sin método local y cerrar la consola inmediatamente"
      - "Borrar el usuario local antes de activar AAA"
      - "Usar Telnet en lugar de SSH"
    answer: 0
    explain: "Separar las listas VTY vs CONSOLE y mantener respaldo local evita quedar sin acceso administrativo ante errores de servidor AAA."
  - q: "¿Qué función cumple el comando 'login block-for 180 attempts 4 within 60'?"
    options:
      - "Activa Quiet-Mode bloqueando intentos VTY durante 180s tras 4 fallos en 60s contra ataques de fuerza bruta"
      - "Apaga las interfaces Ethernet del router"
      - "Cifra las contraseñas en NVRAM"
      - "Habilita DHCP Snooping"
    answer: 0
    explain: "Quiet-Mode mitiga eficazmente diccionarios SSH automatizados manteniendo excepciones vía 'login quiet-mode access-class'."
  - q: "¿Por qué conviene aislar la administración SSH/SNMPv3 en una VRF de gestión dedicada (Management Plane / OOB)?"
    options:
      - "Impide que el tráfico de usuarios en el plano de datos alcance directamente la interfaz administrativa de los equipos"
      - "Aumenta la velocidad de conmutación L2"
      - "Habilita OSPF automáticamente en Internet"
      - "Elimina la necesidad de contraseñas"
    answer: 0
    explain: "La segmentación OOB/Mgmt-VRF reduce drásticamente el riesgo de acceso administrativo desde subredes de clientes comprometidos."
---
## Para qué sirve este tema

Un firewall perimetral sólido sirve de poco si un atacante que ya alcanzó la red interna logra conectarse por SSH con credenciales compartidas a un router de distribución o inyectar rutas falsas en el plano de control. El enfoque **Zero-Trust aplicado a infraestructura de red** parte de una premisa estricta: ningún dispositivo ni segmento es confiable por defecto. Esto exige segmentar los planos operativos del equipo, autenticar y auditar cada sesión y cada comando mediante **AAA (Authentication, Authorization, Accounting)** y aplicar hardening sistemático en Cisco IOS y plataformas equivalentes.

## Los tres planos de seguridad del dispositivo

Todo router o switch gestionado procesa tráfico en tres planos lógicos diferenciados. Separarlos impide que una tormenta de datos o un escaneo de usuarios degrade la CPU del equipo o alcance sus puertos de administración.

| Plano | Qué procesa | Vectores de riesgo | Controles clave |
| :--- | :--- | :--- | :--- |
| **Management Plane** | SSH, HTTPS, SNMPv3, Syslog, NTP | Fuerza bruta, sniffing en texto claro, acceso sin auditoría | VRF OOB dedicada, `access-class` en VTY, AAA TACACS+, banners legales |
| **Control Plane** | OSPF, BGP, EIGRP, ARP, STP, BFD | Inyección de rutas, secuestro de Root Bridge, DoS a la CPU | Autenticación SHA/MD5 entre vecinos, CoPP, BPDU Guard, TTL Security |
| **Data Plane** | Tráfico de usuarios y servidores en tránsito | IP spoofing, escaneos laterales, inundación L2/L3 | ACLs de borde, Zone-Based Firewall, uRPF, Port-Security, DAI/IPSG |

En arquitecturas empresariales se aísla el Management Plane mediante una **VRF de gestión Out-of-Band (OOB)** (`vrf definition MGMT_OOB`) conectada a puertos dedicados, de forma que la tabla de enrutamiento de usuarios ni siquiera conozca el prefijo de administración donde residen el servidor TACACS+, el colector Syslog y el NMS.

## Arquitectura AAA: TACACS+ frente a RADIUS en gestión administrativa

Aunque ambos son protocolos AAA, cumplen roles distintos. **TACACS+ (TCP puerto 49)** cifra el cuerpo completo del paquete (cabeceras AAA, usuario, contraseña y comandos) utilizando un secreto compartido y una función pseudoaleatoria MD5 sobre el payload. Su ventaja decisiva en administración de equipos es que **desacopla Autenticación, Autorización y Accounting**: un ingeniero puede autenticarse contra Active Directory vía TACACS+ y luego el servidor decide comando a comando si puede ejecutar `show running-config` o tiene bloqueado `reload` o `no router ospf`.

**RADIUS (UDP puertos 1812/1813)**, en cambio, combina autenticación y autorización en el mismo intercambio `Access-Request` / `Access-Accept` y cifra únicamente el atributo `User-Password` (deja visibles el resto de atributos salvo que se encapsule en RadSec/TLS). Por ello, TACACS+ es el estándar para acceso administrativo CLI, mientras RADIUS domina el control de acceso de red (802.1X, Wi-Fi Enterprise y VPN).

## Hardening completo, AAA sin bloqueo y verificación en Cisco IOS

Antes de activar `aaa new-model`, define siempre un usuario local de emergencia con hash `scrypt` (PBKDF2/scrypt en IOS modernos, muy superior al legado MD5 tipo 5) y aplica una lista nombrada en las líneas VTY antes de tocar la consola física.

```text
! 1. Credenciales locales de respaldo y cifrado de contraseñas
enable algorithm-type scrypt secret SuperEnable2026!
username admin_backup privilege 15 algorithm-type scrypt secret BackupPass2026!
service password-encryption

! 2. Desactivar servicios legacy y reforzar SSHv2
no ip http server
no ip http secure-server
no service pad
no cdp run
ip domain-name corp.local
crypto key generate rsa modulus 2048
ip ssh version 2
ip ssh time-out 60
ip ssh authentication-retries 2

! 3. Quiet-Mode frente a fuerza bruta SSH
ip access-list standard ACL_MGMT_VTY
 permit 10.10.99.0 0.0.0.255
 deny   any log
login block-for 180 attempts 4 within 60
login quiet-mode access-class ACL_MGMT_VTY
login on-failure log
login on-success log

! 4. Configuración AAA TACACS+ con fallback local seguro
aaa new-model
tacacs server TACACS_CORE
 address ipv4 10.10.99.50
 key 0 ClaveTacacsRobusta2026
aaa group server tacacs+ GRP_TACACS
 server name TACACS_CORE
aaa authentication login VTY_AUTH group GRP_TACACS local
aaa authentication login CON_AUTH local
aaa authorization exec VTY_AUTH group GRP_TACACS local if-authenticated
aaa accounting exec default start-stop group GRP_TACACS
aaa accounting commands 15 default start-stop group GRP_TACACS

line console 0
 login authentication CON_AUTH
 exec-timeout 5 0
line vty 0 4
 access-class ACL_MGMT_VTY in
 login authentication VTY_AUTH
 authorization exec VTY_AUTH
 transport input ssh
 exec-timeout 5 0
```

Tras aplicar la configuración, abre una segunda sesión SSH sin cerrar la actual y comprueba el estado de las sesiones y del servicio AAA:

```text
R1# show ip ssh
SSH Enabled - version 2.0
Authentication timeout: 60 secs; Authentication retries: 2
R1# show login
A default login delay of 1 seconds is applied.
Quiet-Mode configuration: Enabled, Wait-Time: 180, Attempts: 4, Within: 60
R1# show tacacs
Tacacs+ Server: TACACS_CORE/10.10.99.50:49
  Socket opens: 12  Socket closes: 12  Total packets sent: 24  Total packets recv: 24
```

Si deseas granularidad sin servidor externo en equipos pequeños, **Role-Based CLI Access** (`parser view`) permite crear vistas restringidas (`enable view NOC_READONLY`) limitadas exclusivamente a comandos `show`.

## Errores comunes

- **Activar `aaa new-model` sin definir usuario local ni separar consola:** si el servidor TACACS+ es inalcanzable y la lista `default` no incluye `local`, perderás acceso administrativo hasta reiniciar en modo ROMMON.
- **Confundir `FAIL` con `ERROR` en la cadena AAA:** el método `local` de respaldo solo se consulta cuando el servidor TACACS+ no responde (`ERROR`/timeout), nunca cuando rechaza una contraseña incorrecta (`FAIL`).
- **Dejar `enable secret` con algoritmo tipo 5 (MD5) o `password 7`:** los hashes tipo 7 usan cifrado Vigenère reversible al instante y MD5 carece de factor de coste computacional moderno.
- **No configurar `login quiet-mode access-class`:** durante un ataque de diccionario, Quiet-Mode bloquea todas las líneas VTY excepto las IPs autorizadas explícitamente en la ACL de excepción.

## Checklist antes de avanzar

- [ ] Diferenciar claramente qué controles protegen Management Plane, Control Plane y Data Plane.
- [ ] Explicar por qué TACACS+ (TCP 49) supera a RADIUS en autorización por comandos y auditoría CLI.
- [ ] Aplicar `aaa authentication` con lista nombrada en VTY, respaldo `local` y hash `algorithm-type scrypt`.
- [ ] Verificar SSHv2, `access-class`, `login block-for` y contadores reales mediante `show ip ssh`, `show login` y `show tacacs`.
