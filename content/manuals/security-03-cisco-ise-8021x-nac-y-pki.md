---
title: "Ciberseguridad 03 · Cisco ISE NAC (802.1X, MAB, Profiling, CoA) y PKI X.509"
order: 39
category: "Ciberseguridad"
description: "Manual técnico completo de Control de Acceso a la Red (NAC) con Cisco ISE: arquitectura RADIUS/TACACS+, flujos EAP-TLS y PEAP, MAB, Profiling de endpoints, dACL, SGT TrustSec, Change of Authorization (CoA) y despliegue de PKI X.509."
readTimeMinutes: 50
---

# Ciberseguridad 03 · Cisco ISE NAC (802.1X, MAB, Profiling, CoA) y PKI X.509

## 1. Introducción técnica y propósito operativo en entornos reales

Durante décadas, la seguridad de las redes de campus y sucursales se basó en una premisa frágil: si un usuario conectaba un cable Ethernet en una toma de pared o se asociaba a un SSID Wi-Fi corporativo, recibía automáticamente una dirección IP por DHCP y acceso lateral casi irrestricto a toda la subred. Un atacante con acceso físico temporal, una impresora comprometida o un dispositivo personal no autorizado (*Rogue Device*) podía escanear servidores, envenenar tablas ARP/LLMNR y moverse lateralmente sin que ningún control de identidad lo detuviera antes de obtener conectividad IP.

El estándar **IEEE 802.1X** combinado con una plataforma de **Control de Acceso a la Red (NAC)** como **Cisco Identity Services Engine (ISE)** invierte este modelo bajo principios de **Zero Trust Network Access (ZTNA)** en el borde físico e inalámbrico: ningún dispositivo obtiene conectividad de red útil hasta demostrar **quién es** (identidad del usuario o máquina mediante certificados **PKI X.509** o credenciales), **qué es** (**Profiling** de impresoras, teléfonos IP, cámaras IoT o estaciones corporativas) y **en qué estado de salud se encuentra** (**Posture**), recibiendo dinámicamente una **VLAN**, una **dACL** (*Downloadable ACL*) o un **Security Group Tag (SGT)** proporcionales a su nivel de confianza, y pudiendo ser puesto en cuarentena al instante mediante **Change of Authorization (CoA)** si cambia su postura o un SIEM detecta compromiso.

---

## 2. Arquitectura NAC con Cisco ISE y componentes del ecosistema

![Arquitectura NAC con Cisco ISE (802.1X, MAB, Profiling, dACL, CoA) y PKI](/illustrations/manuals/security-03-cisco-ise-8021x-nac-y-pki.svg)

Una implementación empresarial de Cisco ISE separa estrictamente las funciones de autenticación, autorización, visibilidad de contexto y emisión criptográfica de identidades:

1. **Suplicante (Supplicant — Endpoint):** El software en el dispositivo final (cliente nativo 802.1X de Windows/macOS, `wpa_supplicant` en Linux o Cisco AnyConnect/Secure Client NAM). Habla el protocolo **EAPoL (*EAP over LAN*)** directamente en Capa 2 con el puerto del switch o el AP/WLC antes de tener dirección IP.
2. **Autenticador (NAD — Network Access Device):** El switch Cisco Catalyst (IOS-XE) o controlador inalámbrico (WLC 9800). Actúa como puente traductor: encapsula los mensajes **EAPoL** de Capa 2 provenientes del suplicante dentro de paquetes **RADIUS** (UDP `1812` autenticación / `1813` accounting) hacia Cisco ISE, y aplica localmente los resultados de autorización (VLAN, dACL, SGT, URL-Redirect).
3. **Servidor de Políticas (Cisco ISE — Personas PSN, PAN, MnT, pxGrid):**
   - **PAN (*Policy Administration Node*):** Consola maestra donde se diseñan las políticas (*Authentication Policy* y *Authorization Policy*) y se replican configuraciones.
   - **PSN (*Policy Service Node*):** Motor en tiempo real que responde peticiones RADIUS/TACACS+, ejecuta Profiling, evalúa Posture y dispara mensajes **CoA** (UDP `1700` o `3799`).
   - **MnT (*Monitoring and Troubleshooting Node*):** Recolecta logs *RADIUS Live Logs*, sesiones activas y genera informes forenses.
   - **pxGrid (*Platform Exchange Grid*):** Bus cifrado bidireccional (basado en WebSockets/TLS en ISE 3.x) que comparte contexto de identidad (`IP ↔ Usuario ↔ SGT ↔ Riesgo`) en tiempo real con **Cisco FMC/FTD**, SIEMs y plataformas EDR para respuesta automatizada (**ANC — Adaptive Network Control**).
4. **Infraestructura de Clave Pública (PKI X.509 — Root CA / Sub-CA):** Emite certificados digitales firmados (X.509v3) tanto para el servidor ISE (autenticación del servidor RADIUS ante los clientes) como para las máquinas y usuarios corporativos (mediante **GPO Auto-Enrollment**, **SCEP** o **EST** con MDM), habilitando **EAP-TLS**, el método de autenticación 802.1X más seguro del estándar.

---

## 3. Deep-dive técnico: mecánica interna de 802.1X, MAB, CoA y PKI X.509

### 3.1 Secuencia de intercambio EAPoL ↔ RADIUS en EAP-TLS vs PEAP-MSCHAPv2

Antes de que el endpoint envíe siquiera un `DHCP Discover`, el puerto del switch se encuentra en estado **Unauthorized** en el plano de datos (solo deja pasar tramas **EAPoL**, **CDP/LLDP** y opcionalmente tramas críticas según el modo de despliegue):

1. Al detectar enlace (*Link Up*), el switch envía un paquete **EAP-Request/Identity** hacia la dirección MAC multicast estándar `01:80:C2:00:00:03`.
2. El suplicante responde con **EAP-Response/Identity** (ej. `host/LAPTOP-FIN01.corp.local` o `j.perez@corp.local`).
3. El NAD reenvía dicha identidad al PSN de ISE dentro de un paquete **RADIUS Access-Request** (atributos `NAS-IP-Address`, `Calling-Station-ID` con la MAC del endpoint, `NAS-Port-Id` y `EAP-Message`).
4. **Negociación TLS interna:**
   - En **PEAP-MSCHAPv2**, solo el **servidor ISE** presenta su certificado X.509 al cliente para construir un túnel TLS cifrado; dentro del túnel, el cliente envía usuario y respuesta desafío MSCHAPv2 que ISE valida contra Active Directory. Si el usuario desmarca *"Validate server certificate"*, queda expuesto a ataques *Evil Twin* donde un servidor RADIUS falso captura el desafío MSCHAPv2 para cracking offline.
   - En **EAP-TLS** (estándar oro de seguridad), la autenticación es **mutua**: ISE presenta su certificado RADIUS al endpoint **y** exige que el endpoint presente su propio certificado cliente X.509 firmado por la CA corporativa de confianza, verificando vigencia, **Extended Key Usage (EKU: Client Authentication `1.3.6.1.5.5.7.3.2`)**, **Subject Alternative Name (SAN)** y estado de revocación vía **CRL** o **OCSP**. No viajan contraseñas ni hashes por el túnel, haciendo imposible el robo o replay de credenciales por diccionario.
5. Si la autenticación y las condiciones de autorización triunfan, ISE responde con **RADIUS Access-Accept** adjuntando atributos Cisco-AVPair: VLAN asignada (`Tunnel-Private-Group-ID`), nombre de la **dACL** (`ACS:CiscoSecure-Defined-ACL=#ACSACL#-IP-CORP_STD-65a1b2`), y etiqueta **SGT** (`cts:security-group-tag=...`).

### 3.2 MAB (MAC Authentication Bypass) y Profiling dinámico

Impresoras, teléfonos IP, lectores biométricos o cámaras CCTV no tienen suplicante 802.1X. Cuando el switch envía `EAP-Request/Identity` y transcurre el temporizador sin respuesta (ej. 3 intentos), el puerto cae automáticamente a **MAB**: el switch toma la dirección MAC del dispositivo (ej. `0050.569a.1122`) como nombre de usuario y contraseña en un `RADIUS Access-Request` (`Service-Type = Call-Check`).

Debido a que una dirección MAC puede suplantarse fácilmente (*MAC Spoofing*), MAB **nunca** debe otorgar acceso corporativo total basándose únicamente en la MAC. ISE combina MAB con **Profiling**: recolecta atributos pasivos mediante sondas (**RADIUS Accounting**, **DHCP Helper `ip helper-address` hacia PSN**, **HTTP User-Agent**, **CDP/LLDP**, **SNMP**, **NMAP**) para verificar que el comportamiento de red coincide realmente con el fabricante y perfil declarado (ej. una impresora HP que habla PJL/IPP/SNMP), y aplica una **dACL ultra-restrictiva** que solo permite tráfico de impresión hacia el servidor de colas y bloquea todo lo demás.

### 3.3 Change of Authorization (CoA — RFC 5176)

RADIUS tradicional es un protocolo reactivo de petición/respuesta. ¿Qué ocurre cuando un dispositivo recién conectado inicia en una VLAN de aprovisionamiento o se identifica por primera vez vía DHCP Profiling 3 segundos *después* del `Access-Accept` inicial? Aquí interviene **CoA (UDP 1700)**: ISE toma la iniciativa y envía un paquete **CoA-Request** directamente al switch NAD identificando la `Acct-Session-Id` activa. Las acciones CoA clave son:
- **Reauthenticate:** Fuerza al switch a reiniciar el diálogo 802.1X/MAB sin tirar el enlace físico para reevaluar la política con el nuevo perfil o estado de postura.
- **Session Terminate / Bounce Port:** Cierra la sesión o ejecuta un ciclo *shut/no shut* lógico en el puerto cuando un endpoint pasa a cuarentena desde **ANC** o **pxGrid** (por ejemplo, cuando el EDR/SIEM reporta ransomware activo).

### 3.4 Modos de despliegue gradual en switches: Monitor, Low-Impact y Closed

| Modo de Despliegue (IOS-XE) | Comportamiento si falla 802.1X / ISE inalcanzable | Objetivo Operativo en Proyectos NAC | Riesgo de Corte en Producción |
| :--- | :--- | :--- | :--- |
| **Monitor Mode (`authentication open`)** | Permite todo el tráfico incluso si 802.1X/MAB falla; solo registra eventos en ISE | Fase 1 de inventario y descubrimiento sin afectar usuarios mientras se limpian suplicantes y perfiles | **Nulo** (visibilidad total sin impacto) |
| **Low-Impact Mode (`authentication open` + ACL de puerto restrictiva)** | Aplica una **Pre-Auth ACL** en el puerto (solo DHCP, DNS, PXE, AD) antes de autenticar; si falla o hay excepción definida, mantiene acceso mínimo | Fase 2 recomendada antes de cierre estricto; frena ataques laterales de dispositivos no autenticados | **Bajo** (controlado por Pre-Auth ACL) |
| **Closed Mode (sin `authentication open`)** | **Bloqueo total en Capa 2** (`Unauthorized`): solo pasan tramas EAPoL y tráfico de voz CDP/LLDP hasta recibir `Access-Accept` | Fase 3 (**Zero Trust** completo en producción) tras estabilizar PKI, Profiling y *Critical Auth* | **Alto** si no hay *Critical Auth* ni inventario previo |

---

## 4. Tablas de referencia comparativa para diseño NAC y PKI

### Tabla 1: Comparativa de métodos de autenticación 802.1X y mecanismos auxiliares

| Método | Credencial Usada | Validación Mutua (TLS) | Resistencia a Ataques MitM / Spoofing | Uso Recomendado en Producción |
| :--- | :--- | :--- | :--- | :--- |
| **EAP-TLS** | Certificados X.509 (Servidor + Cliente) | **Sí** (TLS mutuo) | **Máxima** (inmune a phishing de claves y cracking offline) | **Estándar obligatorio** para portátiles Windows/macOS, móviles MDM y servidores |
| **PEAP-MSCHAPv2** | Cert. Servidor + Usuario/Contraseña AD | Parcial (solo servidor) | Media (vulnerable si cliente no valida certificado de servidor ISE) | Transición temporal o BYOD controlado mientras se despliega PKI cliente |
| **EAP-TEAP** | Túnel TLS flexible (encadena Máquina + Usuario) | Sí (EAP Chaining) | Alta (reemplazo moderno de EAP-FAST desarrollado en IETF) | Entornos Cisco que exigen validar **ambos**: equipo corporativo Y usuario autenticado |
| **MAB** | Dirección MAC en Capa 2 | No | **Baja** (MAC falsificable trivialmente con `macchanger`) | Impresoras, IoT, CCTV, HVAC combinando Profiling estricto + dACL mínima |

### Tabla 2: Campos críticos de un certificado X.509v3 en despliegues Cisco ISE + PKI

| Campo X.509v3 | Valor Requerido en Certificado **Servidor ISE (EAP)** | Valor Requerido en Certificado **Cliente (Endpoint EAP-TLS)** | Error Típico si se Omite o Configura Mal |
| :--- | :--- | :--- | :--- |
| **Subject / SAN** | FQDN exacto del PSN (`ise-psn01.corp.local`) en **SAN DNS** | `UPN` del usuario (`user@corp.local`) o `DNS` del equipo (`pc01.corp.local`) | El suplicante Windows rechaza el servidor ISE o ISE no encuentra el equipo en AD |
| **Extended Key Usage (EKU)** | `Server Authentication` (`1.3.6.1.5.5.7.3.1`) | `Client Authentication` (`1.3.6.1.5.5.7.3.2`) | El handshake TLS aborta con error *"Unsupported Certificate Purpose"* |
| **Validez y Cadena (Chain)** | Firmado por Sub-CA confiable distribuida por GPO a todos los equipos | Firmado por Sub-CA cargada en **ISE Trusted Certificates** | Error *Unknown CA* o fallo de validación de cadena en el cliente |
| **CDP / AIA (Revocación)** | URL HTTP accesible para que el cliente consulte CRL si aplica | URL HTTP (`http://pki.corp.local/crl/...`) accesible desde ISE | Si el CRL apunta solo a `ldap://` o está caído y ISE exige CRL, falla todo 802.1X |

---

## 5. Configuración completa comentada: Switch Cisco IOS-XE (IBNS 2.0) y PKI/ISE

En switches modernos Cisco Catalyst (IOS-XE 16.x/17.x), Cisco reemplazó la antigua sintaxis estática por **IBNS 2.0 (*Identity-Based Networking Services*)** basada en *C3PL Class-Maps* y *Policy-Maps* (`dot1x system-auth-control` + `service-policy type control subscriber`). Esta arquitectura permite evaluar concurrentemente **802.1X** y **MAB**, aplicar **Critical Auth** si los nodos ISE quedan inalcanzables y descargar **dACLs** dinámicas.

### 5.1 Configuración global AAA, RADIUS, CoA, Profiling y Policy-Map IBNS 2.0

```cisco
! 1. Habilitar AAA nuevo modelo y definir grupo de servidores Cisco ISE
aaa new-model
!
radius server ISE-PSN01
 address ipv4 10.250.20.11 auth-port 1812 acct-port 1813
 automate-tester username ise-probe ignore-acct-port probe-on
 key 7 <CLAVE_RADIUS_SEGURA>
!
radius server ISE-PSN02
 address ipv4 10.250.20.12 auth-port 1812 acct-port 1813
 automate-tester username ise-probe ignore-acct-port probe-on
 key 7 <CLAVE_RADIUS_SEGURA>
!
aaa group server radius ISE-GROUP
 server name ISE-PSN01
 server name ISE-PSN02
 deadtime 15
!
! 2. Listas AAA para 802.1X/MAB y Accounting periódico (imprescindible para Profiling y CoA)
aaa authentication dot1x default group ISE-GROUP
aaa authorization network default group ISE-GROUP
aaa accounting dot1x default start-stop group ISE-GROUP
aaa accounting update newinfo periodic 2880
!
! 3. Habilitar CoA (Change of Authorization) y atributos necesarios para dACL + Profiling
aaa server radius dynamic-author
 client 10.250.20.11 server-key 7 <CLAVE_RADIUS_SEGURA>
 client 10.250.20.12 server-key 7 <CLAVE_RADIUS_SEGURA>
!
ip radius source-interface Loopback0
radius-server attribute 6 on-for-login-auth
radius-server attribute 8 include-in-access-req
radius-server attribute 25 access-request include
radius-server vsa send authentication
radius-server vsa send accounting
!
! 4. Activar 802.1X global y Device Tracking (necesario para conocer la IP de la dACL)
dot1x system-auth-control
device-tracking policy IPDT_MAX_10
 limit address-count 10
 no protocol udp
 tracking enable
!
! 5. Plantilla de política IBNS 2.0 (dot1x primero, luego MAB, con Critical Auth si ISE cae)
class-map type control subscriber match-all DOT1X_FAILED
 match method dot1x
 match result-type method dot1x authoritative
!
class-map type control subscriber match-all MAB_FAILED
 match method mab
 match result-type method mab authoritative
!
class-map type control subscriber match-all AAA_SERVER_DEAD
 match result-type aaa-timeout
!
policy-map type control subscriber PMAP_CAMPUS_ACCESS
 event session-started match-all
  10 class always do-until-failure
   10 authenticate using dot1x priority 10
 event authentication-failure match-first
  10 class AAA_SERVER_DEAD do-until-failure
   10 authorize
   20 pause reauthentication
  20 class DOT1X_FAILED do-until-failure
   10 terminate dot1x
   20 authenticate using mab priority 20
  30 class MAB_FAILED do-until-failure
   10 terminate mab
   20 authentication-restart 60
 event agent-found match-all
  10 class always do-until-failure
   10 terminate mab
   20 authenticate using dot1x priority 10
```

### 5.2 Aplicación en puertos de acceso (Closed Mode con soporte VoIP y DHCP Snooping)

```cisco
! Pre-Auth ACL (en caso de usar Low-Impact Mode) o dACL descargada desde ISE
! En interfaz de usuario final (Closed Mode + Multi-Auth para PC detrás de Teléfono IP)
interface range GigabitEthernet1/0/1 - 24
 description Acceso Usuarios 802.1X + Telefono IP
 switchport mode access
 switchport access vlan 100
 switchport voice vlan 200
 authentication periodic
 authentication timer reauthenticate server
 access-session host-mode multi-domain
 access-session closed
 access-session port-control auto
 mab
 dot1x pae authenticator
 dot1x timeout tx-period 7
 dot1x max-reauth-req 2
 spanning-tree portfast
 device-tracking attach-policy IPDT_MAX_10
 service-policy type control subscriber PMAP_CAMPUS_ACCESS
```

*Nota crítica sobre `access-session host-mode`:*
- **`single-host`:** Solo 1 MAC en el puerto.
- **`multi-domain`:** Exactamente 1 MAC en dominio `DATA` (PC) y 1 MAC en dominio `VOICE` (Teléfono IP), autenticadas independientemente. Es el estándar para escritorios corporativos.
- **`multi-auth`:** Permite múltiples MACs en la VLAN de datos (útil detrás de un mini-switch autorizado o hipervisor), autenticando cada MAC por separado.

### 5.3 Verificación CLI de sesiones activas, dACL descargada y diagnóstico CoA

```cisco
SW-ACCESO-01# show access-session interface GigabitEthernet1/0/12 details
```

**Salida de verificación esperada en Cisco IOS-XE:**
```text
            Interface:  GigabitEthernet1/0/12
               IIF-ID:  0x18B4A002
          MAC Address:  a4bb.6d91.2210
         IPv6 Address:  Unknown
         IPv4 Address:  10.10.100.42
            User-Name:  host/WKS-ING-042.corp.local
               Status:  Authorized
               Domain:  DATA
       Oper host mode:  multi-domain
     Oper control dir:  both
      Session timeout:  N/A
    Common Session ID:  0AFA010B0000004E11223344
      Acct Session ID:  0x0000002B
               Handle:  0xD300004A
       Current Policy:  PMAP_CAMPUS_ACCESS

Local Policies:
        Service Template: DEFAULT_LINKSEC_POLICY_SHOULD_SECURE (priority 150)
Server Policies:
              ACS ACL:  xACSACLx-IP-dACL_CORP_INGENIERIA-66f812a1
       Security Group:  15-Ingenieria (Tag: 15)

Method status list:
       Method           State
       dot1x            Authc Success
       mab              Stopped
```

Observa cómo el switch confirma el estado `Authorized` vía `dot1x Authc Success`, la identidad de máquina (`host/WKS-ING-042.corp.local`), su dirección IP detectada por `device-tracking`, la **dACL descargada** (`xACSACLx-IP-dACL_CORP_INGENIERIA-...`) y el **SGT** asignado (`Tag: 15`). Para inspeccionar exactamente las reglas ACE de esa dACL en el switch se ejecuta `show ip access-lists xACSACLx-IP-dACL_CORP_INGENIERIA-66f812a1`.

### 5.4 Auditoría de certificados PKI X.509 con OpenSSL desde Kali o estación Linux

Antes de cargar un certificado en Cisco ISE o diagnosticar fallos EAP-TLS, conviene validar la cadena, el EKU y los SAN directamente con `openssl`:

```bash
# Inspeccionar SAN, EKU y fechas de vigencia de un certificado cliente o servidor ISE
openssl x509 -in ise-psn01.crt -noout -text | grep -A 3 -E "Subject:|Alternative Name|Extended Key Usage|Validity"

# Verificar que el certificado hoja valida criptográficamente contra la cadena Root+SubCA
openssl verify -CAfile corp-ca-chain.pem ise-psn01.crt
```

---

## 6. Escenario práctico resuelto: migración segura a Zero Trust NAC y cuarentena automática

**Situación:** Una planta industrial y oficinas corporativas sufren infecciones periódicas porque contratistas conectan portátiles personales a los puertos Ethernet de salas de juntas obteniendo acceso directo a servidores internos. Además, existen 120 impresoras y PLCs que no soportan 802.1X.

**Plan de ejecución por fases sin paradas operativas:**

1. **Despliegue de PKI y Auto-Enrollment:** Se configura una Sub-CA en Active Directory Certificate Services (ADCS) publicando dos plantillas: *Workstation Authentication* (auto-inscrita en `Computers` vía GPO, EKU `Client Authentication`, SAN `DNS Name`) y *ISE RADIUS Server* (emitida para los nodos PSN con SAN = FQDN y `Server Authentication`). Se exporta la cadena Root+SubCA y se importa en ISE (`Administration > System > Certificates > Trusted Certificates`).
2. **Fase 1 — Monitor Mode (`2 semanas`):** Se despliega la configuración IBNS 2.0 en los switches **sin** `access-session closed` (dejando `authentication open`). Se habilita `ip helper-address <IP_ISE_PSN>` en las SVIs de distribución para enviar copias de paquetes DHCP hacia ISE. Al cabo de 10 días, `ISE Context Visibility` clasifica automáticamente las 120 impresoras, teléfonos VoIP y PLCs, y confirma qué equipos corporativos ya completan `EAP-TLS` exitosamente.
3. **Fase 2 — Creación de Políticas de Autorización Granulares:**
   - Regla 1 (`EAP-TLS` + Grupo AD `Domain Computers` + Certificado válido): **Permit** → VLAN `100` + `dACL_CORP_WORKSTATION` + SGT `Empleados`.
   - Regla 2 (`MAB` + `Profile = HP-Printer` + OUI verificado): **Permit** → VLAN `150` + `dACL_PRINTER_ONLY` (permite únicamente puertos `9100/tcp`, `515/tcp` y `631/tcp` **solo** desde el servidor de impresión `10.10.5.20`; bloquea todo tráfico saliente iniciado por la impresora).
   - Regla 3 (`MAB` + Perfil desconocido / Invitado): **Quarantine / Guest** → VLAN `999` aislada con acceso solo a Internet mediante portal cautivo o bloqueo interno total.
4. **Fase 3 — Paso a Closed Mode + Integración CoA/pxGrid:** Se aplica `access-session closed` progresivamente piso por piso. Cuando un contratista intenta conectar un portátil sin certificado en una sala de juntas, `802.1X` falla, cae a `MAB`, no coincide con ningún perfil IoT autorizado y queda confinado en la VLAN `999` sin visibilidad hacia ningún servidor interno. Adicionalmente, ante una alerta crítica en el SIEM/EDR sobre un portátil infectado, se dispara una acción **ANC Quarantine** vía API/pxGrid: ISE envía un **CoA-Request** al switch en menos de 1 segundo, revoca la dACL corporativa y aplica `dACL_QUARANTINE` (permitiendo únicamente comunicación con el servidor EDR/remediación).

---

## 7. Errores comunes y troubleshooting en producción

- **Olvidar `ip radius source-interface` o discordancia entre IP de origen y Network Device en ISE:** Si el switch envía paquetes RADIUS desde la IP física de enlace en lugar de su `Loopback0` de gestión, ISE descarta silenciosamente la petición con error *Unknown NAD* porque no encuentra esa IP en su inventario de *Network Devices*.
- **Omitir `ip device tracking` (o `device-tracking`) en switches IOS-XE:** Sin seguimiento de IP del endpoint, el switch no puede sustituir la palabra clave `any` de origen en una **dACL** descargada desde ISE, provocando que la dACL falle al aplicarse (`ACL Download Failed` o bloqueo total de tráfico autorizado).
- **No configurar `Critical Auth` (`AAA_SERVER_DEAD`) antes de activar `Closed Mode`:** Si se pierde el enlace WAN hacia los PSN de ISE y un switch reinicia o caducan las reautenticaciones, todos los puertos quedarían bloqueados en estado `Unauthorized` sin acceso ni siquiera a los teléfonos de emergencia.
- **Usar *MAC Spoofing* sobre impresoras sin restricciones de dACL o puerto:** Si un atacante lee la etiqueta MAC impresa en una impresora y la clona en su portátil Linux, superará `MAB`. Contramedidas obligatorias: dACL ultra-específica (la impresora solo habla con el servidor de impresión, jamás con AD/RDP/SMB), *Port Security* o verificación activa SNMP/NMAP de Profiling que revoque la sesión vía CoA si cambia la huella del sistema operativo.
- **Caducidad del certificado del PSN en ISE o bloqueo de puertos CRL/OCSP:** Cuando caduca el certificado EAP de ISE, todos los clientes Windows rechazan simultáneamente la conexión 802.1X de un día para otro. Configurar alertas automáticas en ISE 60 días antes de expiración y asegurar rutas hacia los puntos de distribución CRL HTTP.

---

## 8. Checklist de dominio y verificación rápida

- [ ] Explicas con precisión el rol de Suplicante (EAPoL), Autenticador (NAD/RADIUS), ISE (PAN/PSN/MnT/pxGrid) y la PKI X.509.
- [ ] Sabes por qué **EAP-TLS** (autenticación mutua por certificado) es muy superior a **PEAP-MSCHAPv2** y **MAB**.
- [ ] Entiendes la diferencia operativa entre **Monitor Mode**, **Low-Impact Mode** y **Closed Mode** en una migración sin cortes.
- [ ] Configuras correctamente **IBNS 2.0** (`policy-map type control subscriber`), `multi-domain`, `device-tracking`, `aaa server radius dynamic-author` (CoA) y *Critical Auth*.
- [ ] Verificas sesiones activas, dACLs descargadas y estados de método en el switch mediante `show access-session interface ... details`.
- [ ] Validaste que los certificados PKI cumplen con **SAN**, **EKU** (`Server Auth` / `Client Auth`) y puntos **CRL/OCSP** accesibles.
