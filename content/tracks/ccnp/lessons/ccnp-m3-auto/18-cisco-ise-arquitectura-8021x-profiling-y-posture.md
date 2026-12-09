---
title: "Cisco ISE (Identity Services Engine): Personas, Profiling, Posture y pxGrid"
order: 18
duration: 55
objectives:
  - "Diseñar arquitecturas distribuidas de Cisco ISE comprendiendo sus cuatro Personas: PAN, MnT, PSN y pxGrid."
  - "Diferenciar mecanismos de visibilidad y control: 802.1X, MAB, WebAuth, Profiling de endpoints, Posture Assessment, BYOD y Guest."
  - "Integrar Cisco ISE con TrustSec (SGT), Catalyst Center, firewalls FTD/FortiGate vía pxGrid y Change of Authorization (CoA)."
examTopics: ["ENCOR 5.2", "ENCOR 5.3", "SCOR 3.1"]
quiz:
  - q: "¿Qué Persona (Persona/Rol) dentro de un clúster Cisco ISE recibe directamente las peticiones RADIUS/TACACS+ de switches, WLCs y VPNs?"
    options:
      - "PSN (Policy Service Node)"
      - "PAN (Policy Administration Node)"
      - "MnT (Monitoring and Troubleshooting Node)"
      - "WLC Anchor"
    answer: 0
    explain: "Los PSN evalúan políticas y responden peticiones RADIUS/TACACS+/WebAuth en tiempo real; PAN gestiona la configuración maestra y MnT recolecta logs y reportes."
  - q: "¿Cómo permite Cisco ISE identificar automáticamente si un dispositivo conectado sin cliente 802.1X es una impresora HP, cámara IP o teléfono Cisco?"
    options:
      - "Mediante ISE Profiling recolectando sondas DHCP, HTTP User-Agent, CDP/LLDP, MAC OUI y SNMP desde la red"
      - "Instalando un agente AnyConnect en la bombilla o impresora"
      - "Consultando únicamente la tabla BGP del ISP"
      - "Desactivando la VLAN nativa en todos los troncales"
    answer: 0
    explain: "El servicio Profiling analiza atributos pasivos/activos (DHCP Option 55/60, OUI, CDP/LLDP, nmap/HTTP) para clasificar dispositivos IoT sin supplicant 802.1X."
  - q: "¿Qué protocolo estándar usa Cisco ISE para compartir contexto de identidad (IP, Usuario, SGT, Postura) en tiempo real con Firewalls FTD, SIEM y Catalyst Center?"
    options:
      - "pxGrid (Platform Exchange Grid)"
      - "HSRPv2"
      - "LACP 802.3ad"
      - "TFTP"
    answer: 0
    explain: "pxGrid actúa como bus de intercambio bidireccional basado en publish/subscribe (WebSockets/STOMP sobre TLS) compartiendo sesiones y permitiendo acciones ANC de cuarentena."
  - q: "¿Qué mensaje RADIUS envía Cisco ISE al switch cuando cambia la postura o perfil de un usuario ya conectado para aplicar una nueva dACL o VLAN sin desconectar el cable?"
    options:
      - "RADIUS CoA (Change of Authorization, UDP puerto 3799)"
      - "RADIUS Accounting Stop"
      - "EAP-Success inicial"
      - "BPDU TCN"
    answer: 0
    explain: "CoA (RFC 5176, UDP 3799/1700) permite a ISE re-autenticar, aislar en cuarentena o modificar dinámicamente la autorización de una sesión activa."
---

## Para qué sirve este tema

En arquitecturas empresariales **Zero Trust** y **Cisco SD-Access**, la dirección IP dejó de ser sinónimo de identidad o confianza. **Cisco ISE (Identity Services Engine)** es la plataforma central de política de acceso a red (**NAC**), administración de dispositivos (**TACACS+**) y microsegmentación (**TrustSec SGT**). Comprender su arquitectura distribuida por Personas, el ciclo completo de autenticación **802.1X/MAB**, el **Profiling**, **Posture** y **pxGrid** resulta esencial tanto en **CCNP ENCOR (`350-401`)** como en entornos reales de ciberseguridad corporativa.

## Arquitectura Distribuida de Cisco ISE: Las Cuatro Personas

Un despliegue pequeño (hasta ~500 endpoints) puede operar en un nodo único *Standalone* o par *High Availability* ejecutando todos los servicios; en redes medianas o globales se separan los roles (**Personas**) para escalar rendimiento y tolerancia a fallos:

| Persona ISE | Función Principal | Redundancia Típica |
| :--- | :--- | :--- |
| **PAN** (*Policy Administration Node*) | Aloja la interfaz web de administración, base de datos maestra de políticas, identidades y certificados | Par **Primary / Secondary** (replicación síncrona) |
| **MnT** (*Monitoring & Troubleshooting*) | Recibe Syslog/RADIUS Accounting de todos los PSNs; provee *RADIUS Live Logs*, alertas y reportes | Par **Primary / Secondary** (ambos reciben logs en paralelo) |
| **PSN** (*Policy Service Node*) | **Motor en línea:** atiende peticiones **RADIUS (1812/1813)**, **TACACS+ (49)**, Portales Cautivos WebAuth y sensores Profiling | **N nodos** activos tras Load Balancer o listas en NADs; escalado horizontal |
| **pxGrid** (*Platform Exchange Grid*) | Bus seguro publish/subscribe para compartir contexto y acciones de cuarentena (**ANC**) con FTD/FMC, SIEM y **Catalyst Center** | Mínimo 2 nodos para HA |

## Flujo de Acceso: 802.1X, MAB, Profiling y Posture

Cuando un dispositivo se conecta a un puerto de switch o SSID Wi-Fi protegido con ISE:

```text
[ Endpoint ] <---(1) EAPoL 802.1X (o MAB si no responde)---> [ Switch Catalyst (NAD) ] <---RADIUS (UDP 1812)---> [ ISE PSN ]
                                                                                                                     |
     (3) Si cambia perfil/postura -> CoA (UDP 3799) <----------------------------------------------------------------+
     (2) Devuelve: dACL + VLAN Dinámica + SGT (TrustSec) + URL Redirect (si requiere Posture/Guest)
```

1. **Authentication Policy (¿Quién eres?):** Valida credenciales **EAP-TLS** (certificados X.509 — estándar recomendado), **PEAP-MSCHAPv2** contra Active Directory, o **MAB** (*MAC Authentication Bypass*) para cámaras/impresoras IoT tras fallar el timeout EAP.
2. **Profiling (¿Qué dispositivo eres?):** Empleando sondas **DHCP (`ip helper-address <IP-PSN>`)**, **RADIUS**, **HTTP**, **CDP/LLDP** y **SNMP**, ISE identifica automáticamente el fabricante y tipo exacto (ej. *Cisco-IP-Phone* o *Hikvision-Camera*) disparando un **CoA** inmediato para asignarle la política correcta (o detectar spoofing de MAC).
3. **Posture Assessment (¿Está sano el equipo?):** Con ayuda de **Cisco AnyConnect / Secure Client ISE Posture**, verifica antes de dar acceso total si el portátil tiene antivirus actualizado, cifrado BitLocker y parches del sistema operativo. Mientras no cumpla, recibe una ACL de redirección restringida solo a servidores de actualización; al aprobar, ISE envía **CoA** liberando el acceso completo.
4. **BYOD & Guest Portals:** Flujos web autoservicio para onboarding seguro de teléfonos personales (emisión automática de certificado desde la CA interna de ISE) y portales de invitados con patrocinador (*Sponsor Approval*).

## Enforcement Dinámico en Cisco IOS-XE (IBNS 2.0 / TrustSec)

Frente al modo clásico antiguo, **IBNS 2.0 (*Identity-Based Networking Services*)** permite definir políticas modulares (`policy-map type control subscriber`) directamente en el switch Catalyst:

```cisco
! 1. Configuración global RADIUS CoA, Device-Tracking y TrustSec en el Switch (NAD)
aaa new-model
radius server ISE-PSN1
 address ipv4 10.90.0.21 auth-port 1812 acct-port 1813
 key IseRadiusSecret2026!
!
aaa group server radius GRP_ISE
 server name ISE-PSN1
!
aaa authentication dot1x default group GRP_ISE
aaa authorization network default group GRP_ISE
aaa accounting dot1x default start-stop group GRP_ISE
!
aaa server radius dynamic-author
 client 10.90.0.21 server-key IseRadiusSecret2026!
!
dot1x system-auth-control
ip device tracking
!
! 2. Habilitar sonda DHCP hacia el PSN Profiler en la SVI de usuarios
interface Vlan10
 ip helper-address 10.90.0.21
!
! 3. Puerto de acceso 802.1X con fallback MAB y Multi-Domain (PC + Teléfono IP)
interface GigabitEthernet1/0/5
 switchport mode access
 switchport access vlan 10
 switchport voice vlan 150
 authentication host-mode multi-domain
 authentication order dot1x mab
 authentication port-control auto
 dot1x pae authenticator
 mab
```

```cisco
Switch# show authentication sessions interface GigabitEthernet1/0/5 details
```

## Errores comunes

- **Omitir `aaa server radius dynamic-author` en el switch:** Sin este bloque, el switch rechazará todos los paquetes **CoA (UDP 3799)** enviados por ISE, dejando bloqueados los cambios de postura, profiling y cuarentena remota ANC.
- **Usar `authentication host-mode single-host` en un puerto con teléfono IP + PC:** Solo permite una MAC autenticada; el teléfono y la PC deben operar en **`multi-domain`** (1 MAC de voz + 1 MAC de datos) o `multi-auth` si hay múltiples hosts tras un dock/switch.
- **Activar Profiling en ISE sin configurar `ip helper-address <IP-PSN>` ni envío de traps/CDP:** Sin sondas de red llegando al PSN, ISE no podrá distinguir una impresora de un portátil falsificando su MAC.
- **Desplegar modo estricto (`closed`) sin haber probado primero en modo `monitor` (*Low-Impact Mode*):** Cortará impresoras, relés o dispositivos críticos que aún no estaban inventariados.

## Checklist antes de avanzar

- [ ] Diferencio los roles de **PAN**, **MnT**, **PSN** y **pxGrid** en un clúster distribuido Cisco ISE.
- [ ] Trazo el flujo completo **802.1X / MAB → Profiling → Posture / WebAuth → dACL / SGT / CoA**.
- [ ] Configuro IBNS/802.1X en switches Catalyst incluyendo `dynamic-author` para soporte CoA y modo `multi-domain`.
- [ ] Verifico sesiones activas, dominio y perfil aplicado con `show authentication sessions interface ... details`.
