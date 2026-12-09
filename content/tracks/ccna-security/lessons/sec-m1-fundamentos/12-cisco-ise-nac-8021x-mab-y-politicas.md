---
title: "Control de Acceso a Red (NAC) con Cisco ISE: 802.1X, MAB, dACL y CoA"
order: 12
duration: 50
objectives:
  - "Comprender el rol de Cisco ISE dentro de una arquitectura NAC con Supplicant, Authenticator (Switch/WLC) y Authentication Server."
  - "Configurar autenticación IEEE 802.1X y MAB (MAC Authentication Bypass) en puertos de switch Cisco Catalyst con IBNS."
  - "Implementar autorización dinámica desde ISE: Downloadable ACLs (dACL), asignación dinámica de VLAN y Change of Authorization (CoA)."
examTopics: ["SCOR 3.1", "SEC 1.2"]
lab: "sec-28-dot1x-y-mab-switch-radius"
quiz:
  - q: "¿Qué tres entidades participan en el estándar IEEE 802.1X?"
    options:
      - "Supplicant (endpoint), Authenticator (switch o WLC) y Authentication Server (Cisco ISE / RADIUS)"
      - "Cliente DHCP, Servidor TFTP y Router OSPF"
      - "Browser, Proxy HTTP y Firewall NAT"
      - "Root Bridge, Designated Port y Alternate Port"
    answer: 0
    explain: "802.1X define tres roles: Supplicant (software cliente en el equipo), Authenticator (puerto del switch/WLC que bloquea tráfico hasta validar) y Authentication Server (RADIUS/ISE)."
  - q: "¿Por qué puertos y protocolos se encapsula el diálogo 802.1X entre el PC y el Switch frente al diálogo entre el Switch y Cisco ISE?"
    options:
      - "Entre PC y Switch viaja por EAPoL (Capa 2, sin IP); entre Switch y Cisco ISE viaja encapsulado dentro de RADIUS (UDP 1812/1813)"
      - "Ambos tramos usan HTTP puerto 80"
      - "Entre PC y Switch viaja por BGP y entre Switch e ISE por OSPF"
      - "Ambos tramos viajan por Telnet TCP/23"
    answer: 0
    explain: "Como el equipo recién conectado aún no tiene dirección IP antes de autenticarse, utiliza EAP over LAN (EAPoL) en Capa 2; el switch traduce ese EAP a paquetes RADIUS hacia ISE."
  - q: "¿En qué consiste MAB (MAC Authentication Bypass) y qué riesgo de seguridad conlleva?"
    options:
      - "Usa la dirección MAC física del dispositivo como usuario/contraseña cuando este no tiene supplicant 802.1X; es vulnerable a MAC Spoofing si no se acompaña de Profiling"
      - "Cifra toda la comunicación del puerto con AES-256 sin contraseña"
      - "Permite acceso de administrador root por SSH a todos los switches"
      - "Desactiva DHCP en toda la VLAN"
    answer: 0
    explain: "MAB autentica dispositivos sin agente 802.1X (impresoras, cámaras) consultando su MAC contra ISE; como una MAC puede clonarse, debe combinarse con dACLs restrictivas y Profiling."
  - q: "¿Qué ventaja ofrece usar una dACL (Downloadable ACL) enviada por Cisco ISE en lugar de programar ACLs estáticas locales en 100 switches?"
    options:
      - "Las reglas L3/L4 se administran de forma centralizada en ISE y el switch descarga dinámicamente la ACL exacta que necesita ese usuario mientras dure su sesión"
      - "Las dACLs funcionan sin necesidad de conexión con el servidor RADIUS"
      - "Permiten enrutar BGP sin IP"
      - "Reemplazan por completo los cables Ethernet"
    answer: 0
    explain: "Al recibir Access-Accept, el switch descarga la dACL directamente desde ISE y la aplica temporalmente al puerto hasta que el usuario se desconecta."
---

## Para qué sirve este tema

Un puerto Ethernet abierto en una sala de juntas o pasillo permite que cualquier visitante conecte un portátil o un dispositivo malicioso y obtenga IP por DHCP al instante. **Network Access Control (NAC)** con **Cisco ISE** aplica el principio **Zero Trust desde el primer paquete en Capa 2**: ningún dispositivo obtiene acceso a la red ni dirección IP hasta que demuestra quién es (**802.1X** o **MAB**), tras lo cual ISE instruye al switch qué **VLAN**, **dACL** o **etiqueta SGT** debe aplicarse exactamente a esa sesión.

## Los Tres Actores de IEEE 802.1X y Flujo EAPoL → RADIUS

```text
[ Supplicant (PC / Portátil) ] <--- EAPoL (Capa 2, MAC Multicast 0180.c200.0003) ---> [ Authenticator (Switch) ] <--- RADIUS (UDP 1812/1813) ---> [ Cisco ISE (Auth Server) ]
```

| Rol 802.1X | Dispositivo Real | Qué Hace Antes y Durante la Autenticación |
| :--- | :--- | :--- |
| **Supplicant** | PC Windows/macOS/Linux (`AnyConnect NAM` o nativo) | Envía credenciales o certificado **EAP-TLS** cuando el switch solicita identidad |
| **Authenticator** | Switch Catalyst / WLC (`NAD`) | Mantiene el puerto en estado **No Autorizado** (solo pasa `EAPoL`, `CDP`, `STP`); reenvía EAP dentro de RADIUS hacia ISE |
| **Authentication Server** | **Cisco ISE** (o FreeRADIUS) | Valida identidad contra **Active Directory** / PKI y responde `Access-Accept` con atributos de autorización (**dACL / VLAN / SGT**) |

### ¿Qué pasa con Impresoras, Cámaras IP y VoIP sin Supplicant? (MAB)
Cuando un puerto configurado con `authentication order dot1x mab` envía peticiones `EAP-Request/Identity` y el dispositivo conectado no responde tras expirar el temporizador (`tx-period`), el switch pasa automáticamente a **MAB (*MAC Authentication Bypass*)**: toma la dirección MAC origen de la primera trama (ej. `aabb.cc00.1122`), y la envía a Cisco ISE como `User-Name` y `User-Password`. En ISE, si esa MAC pertenece al grupo autorizado de impresoras o sensores IoT (y coincide con los atributos de **Profiling**), devuelve acceso restringido únicamente a los puertos necesarios (ej. TCP/9100 hacia el servidor de impresión).

## Atributos de Autorización Dinámica en Cisco ISE: VLAN, dACL y CoA

Al aprobar una sesión (`Access-Accept`), ISE no se limita a decir "sí": inyecta en tiempo real controles granulares sobre el puerto del switch:

- **Asignación Dinámica de VLAN:** Mueve el puerto a `VLAN 10` (Empleados), `VLAN 30` (IoT) o `VLAN 999` (Cuarentena / Invitados) sin modificar manualmente configuraciones de puerto en el switch.
- **Downloadable ACL (`dACL`):** En lugar de replicar manualmente ACLs en cientos de switches, ISE envía el contenido de la ACL en atributos RADIUS (`cisco-avpair = ip:inacl=...`) al puerto durante esa sesión.
- **RADIUS CoA (*Change of Authorization*, UDP `3799`):** Si el equipo falla una comprobación de antivirus o dispara una alerta IPS/pxGrid, ISE envía un paquete **CoA Bounce/Reauth** al switch obligando a degradar sus permisos al instante sin esperar al reinicio del puerto.

## Configuración Completa en Switch Catalyst (Modo Monitor → Closed)

La buena práctica oficial al desplegar NAC en producción es comenzar en **Monitor Mode** (`authentication open`), verificar en *ISE Live Logs* que todos los dispositivos pasan sin errores, y finalmente retirar `authentication open` pasando a **Closed Mode**:

```cisco
configure terminal
! 1. Definir servidor Cisco ISE y habilitar CoA
aaa new-model
radius server ISE-01
 address ipv4 10.90.0.21 auth-port 1812 acct-port 1813
 key RadiusSecret2026!
!
aaa group server radius ISE_SERVERS
 server name ISE-01
!
aaa authentication dot1x default group ISE_SERVERS
aaa authorization network default group ISE_SERVERS
aaa accounting dot1x default start-stop group ISE_SERVERS
!
aaa server radius dynamic-author
 client 10.90.0.21 server-key RadiusSecret2026!
!
dot1x system-auth-control
!
! 2. Configurar puerto de acceso corporativo con 802.1X + MAB + Multi-Domain
interface GigabitEthernet0/5
 switchport mode access
 switchport access vlan 10
 switchport voice vlan 150
 authentication host-mode multi-domain
 authentication order dot1x mab
 authentication priority dot1x mab
 authentication port-control auto
 authentication periodic
 authentication timer reauthenticate server
 mab
 dot1x pae authenticator
 spanning-tree portfast
end
```

### Verificación de Sesiones 802.1X / MAB y dACLs Descargadas
```cisco
Switch# show authentication sessions interface GigabitEthernet0/5 details
Interface:  GigabitEthernet0/5
MAC Address:  0050.56ab.1122
IPv4 Address: 10.10.10.55
User-Name:    corp\jdoe
Status:       Authorized
Domain:       DATA
Method status list:
  Method       State
  dot1x        Authc Success
ACS ACL:      xACSACLx-IP-PERMIT_CORP_DATA-65421a
```

## Errores comunes

- **Desplegar directamente en modo `Closed` (sin `authentication open`) en una red en producción:** Bloqueará impresoras, lectores biométricos, relojes checadores y teléfonos no registrados en ISE dejando sedes incomunicadas.
- **Olvidar configurar `authentication timer reauthenticate server` con temporizadores razonables o sin `dot1x system-auth-control`:** Sin el comando global `dot1x system-auth-control`, los puertos ignorarán la configuración `dot1x pae authenticator`.
- **Dejar MAB sin `dACL` restrictiva ni Profiling:** Cualquier atacante que lea la MAC impresa en la etiqueta de una impresora de pasillo podría clonarla en su portátil y entrar con acceso amplio si el perfil MAB otorga `permit ip any any`.

## Checklist antes de avanzar

- [ ] Explico la interacción **Supplicant ↔ Authenticator (EAPoL) ↔ Cisco ISE (RADIUS UDP 1812/1813)**.
- [ ] Configuro puertos Catalyst en modo **Monitor** y **Closed** combinando **`dot1x`**, **`mab`** y **`multi-domain`**.
- [ ] Entiendo cómo operan **dACL**, **VLAN dinámica** y **RADIUS CoA (UDP 3799)** desde ISE.
- [ ] Audito el estado `Authorized`, método y dACL activa con `show authentication sessions interface ... details`.
