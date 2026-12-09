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
## Para qué sirve este tema

En una red empresarial sin control de acceso en puerto, cualquier persona que conecte un portátil a una toma Ethernet de sala de reuniones obtiene IP por DHCP y acceso inmediato a la VLAN corporativa. Desplegar **AAA real con FreeRADIUS y TACACS+** junto con **IEEE 802.1X y MAB (MAC Authentication Bypass)** cierra esa brecha: los administradores quedan autenticados y auditados comando a comando por TACACS+, mientras que los dispositivos finales solo acceden a la red tras superar el control NAC en el switch.

## Arquitectura comparada: TACACS+ vs RADIUS y roles 802.1X

El diseño corporativo separa el plano de administración del plano de acceso de endpoints porque cada protocolo optimiza una función distinta:

| Criterio | TACACS+ (Cisco / `tac_plus`) | RADIUS (`FreeRADIUS`) |
| :--- | :--- | :--- |
| **Transporte y puertos** | TCP 49 | UDP 1812 (Auth/Authz) y UDP 1813 (Accounting) |
| **Cifrado de paquetes** | Cifra el cuerpo completo del paquete (usuario, clave y comandos) | Cifra únicamente el atributo `User-Password` usando secreto compartido |
| **Modelo AAA** | Separa estrictamente Autenticación, Autorización y Accounting | Combina Autenticación y Autorización en `Access-Accept` |
| **Soporte EAP / NAC** | No soporta EAPoL ni 802.1X | Estándar nativo para 802.1X, MAB, Wi-Fi Enterprise y VPN |
| **Caso de uso ideal** | Gestión CLI granular de routers, switches y firewalls | Control de acceso de usuarios, PCs, teléfonos IP e impresoras |

En **IEEE 802.1X** intervienen tres entidades: el **Supplicant** (cliente con agente 802.1X como NetworkManager o Windows Native Supplicant), el **Authenticator** (switch Cisco de acceso) y el **Authentication Server** (FreeRADIUS). Hasta que la autenticación concluye con éxito, el puerto permanece en estado `unauthorized` y únicamente permite tramas **EAPoL (EtherType `0x888E`)**, descartando ARP, DHCP o IP.

## Flujo de paquetes EAPoL, RADIUS y respaldo MAB

1. Al subir el enlace físico, el switch envía un paquete `EAP-Request/Identity` en Capa 2 hacia la MAC multicast PAE (`01:80:c2:00:00:03`).
2. El Supplicant responde con `EAP-Response/Identity`. El switch actúa como traductor: encapsula ese mensaje EAP dentro de un `RADIUS Access-Request` hacia UDP 1812 de FreeRADIUS.
3. FreeRADIUS negocia el túnel TLS (por ejemplo **EAP-PEAP** o **EAP-TLS** con certificados) directamente con el Supplicant a través del switch, valida credenciales y devuelve `RADIUS Access-Accept` incluyendo opcionalmente atributos de **asignación dinámica de VLAN** (`Tunnel-Type = VLAN`, `Tunnel-Private-Group-Id = 10`).
4. Si el dispositivo conectado es una impresora de red o cámara IP sin suplicante, agota los reintentos EAPoL. Con la secuencia `authentication order dot1x mab`, el switch captura la MAC origen del primer paquete, la envía a FreeRADIUS como usuario y contraseña en un nuevo `Access-Request` (**MAB**) y asigna la VLAN correspondiente (por ejemplo, VLAN 30 de IoT o VLAN de invitados).

## Despliegue en FreeRADIUS y Cisco IOS (TACACS+ y 802.1X)

En el servidor Linux con **FreeRADIUS** (`/etc/freeradius/3.0/`), se autoriza al switch como cliente NAS en `clients.conf` y se declaran los perfiles de usuario o MAC en `users` (o `mods-config/files/authorize`):

```text
# /etc/freeradius/3.0/clients.conf
client SW_ACCESO_1 {
    ipaddr = 10.10.20.11
    secret = RadiusLabSecret2026
    nas_type = cisco
}

# /etc/freeradius/3.0/mods-config/files/authorize
operador1 Cleartext-Password := "UserPass2026"
    Tunnel-Type = VLAN,
    Tunnel-Medium-Type = IEEE-802,
    Tunnel-Private-Group-Id = "10"

# Entrada MAB para impresora (MAC en minúsculas sin separadores)
005056ab1234 Cleartext-Password := "005056ab1234"
    Tunnel-Type = VLAN,
    Tunnel-Medium-Type = IEEE-802,
    Tunnel-Private-Group-Id = "30"
```

Para depurar FreeRADIUS en vivo y observar cada atributo intercambiado durante una prueba 802.1X/MAB, se detiene el servicio y se ejecuta `sudo freeradius -X`. Mientras tanto, en el switch Cisco IOS se integran tanto TACACS+ para administradores como RADIUS + 802.1X/MAB para puertos de acceso:

```text
aaa new-model
tacacs server TAC_SRV
 address ipv4 10.10.20.50
 key SecretoTacacs2026
radius server RAD_SRV
 address ipv4 10.10.20.51 auth-port 1812 acct-port 1813
 key RadiusLabSecret2026

aaa authentication login ADMIN_VTY group tacacs+ local
aaa authorization exec ADMIN_VTY group tacacs+ local
aaa accounting commands 15 default start-stop group tacacs+
aaa authentication dot1x default group radius
aaa authorization network default group radius

dot1x system-auth-control

interface GigabitEthernet0/5
 description Puerto_NAC_Usuario_o_IoT
 switchport mode access
 switchport access vlan 99
 authentication order dot1x mab
 authentication priority dot1x mab
 authentication port-control auto
 authentication host-mode multi-auth
 dot1x pae authenticator
 mab
 spanning-tree portfast
```

En la verificación sobre IOS, `show authentication sessions interface Gi0/5 details` confirma el método activo (`dot1x` o `mab`), el estado `Authz Success` y la VLAN aplicada dinámicamente por RADIUS.

## Errores comunes

- **Olvidar `aaa authorization network default group radius`:** aunque la autenticación 802.1X sea exitosa, sin autorización de red el switch ignora los atributos de VLAN dinámica enviados en el `Access-Accept`.
- **Formato incorrecto de la MAC en MAB:** Cisco IOS envía por defecto la MAC en minúsculas sin guiones ni dos puntos (`aabbccddeeff`); si FreeRADIUS la tiene registrada con `:` (`aa:bb:cc:dd:ee:ff`), el acceso será rechazado.
- **Usar `host-mode single-host` cuando hay teléfono IP + PC en el mismo puerto:** para autenticar de forma independiente ambos dispositivos en la misma toma física debe emplearse `multi-domain` (una sesión de voz y una de datos) o `multi-auth`.
- **Probar `dot1x` sin `dot1x system-auth-control` global:** aunque la interfaz acepte los comandos, el proceso authenticator no enviará peticiones EAPoL.

## Checklist antes de avanzar

- [ ] Diferenciar puertos y modelo de cifrado entre TACACS+ (TCP 49) y RADIUS (UDP 1812/1813).
- [ ] Trazar el flujo completo EAPoL entre Supplicant, Switch Authenticator y FreeRADIUS.
- [ ] Configurar `authentication order dot1x mab` y `aaa authorization network` para VLAN dinámica.
- [ ] Depurar fallos reales inspeccionando `freeradius -X` y `show authentication sessions`.
