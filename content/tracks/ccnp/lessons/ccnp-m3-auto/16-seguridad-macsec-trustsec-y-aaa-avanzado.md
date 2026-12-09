---
title: "Seguridad Infraestructura ENCOR: MACsec (802.1AE), TrustSec SGT y CoPP"
order: 16
duration: 45
objectives:
  - "Comprender el cifrado hop-by-hop de Capa 2 mediante IEEE 802.1AE (MACsec) y MKA."
  - "Diferenciar segmentación basada en grupos de seguridad (TrustSec SGT) y políticas AAA TACACS+ por comandos."
examTopics: ["ENCOR-4.1", "ENCOR-4.2", "ENCOR-4.3"]
lab: "ccnp-48-macsec-y-aaa-tacacs-ios"
quiz:
  - q: "¿En qué capa OSI cifra MACsec (IEEE 802.1AE) el tráfico protegiendo encabezados superiores (IP/TCP/UDP) contra sniffing físico?"
    options:
      - "Capa 2 (Enlace de Datos) salto a salto"
      - "Capa 7 SSL/TLS"
      - "Capa 4 únicamente UDP"
      - "Capa 1 física analógica"
    answer: 0
    explain: "MACsec cifra toda la trama Ethernet tras las direcciones MAC origen/destino usando MKA para negociación de llaves SAK."
  - q: "¿Qué protocolo intercambia y rota las llaves criptográficas de sesión entre dos equipos MACsec?"
    options:
      - "MKA (MACsec Key Agreement Protocol)"
      - "ISAKMP Fase 1"
      - "SNMPv3"
      - "TACACS+"
    answer: 0
    explain: "MKA verifica identidad CAK/CKN y deriva SAK dinámicas para cifrado GCM-AES-128/256."
  - q: "¿Qué identifica un Security Group Tag (SGT) dentro de Cisco TrustSec en lugar de depender exclusivamente de listas ACL basadas en IPs?"
    options:
      - "Un identificador lógico de rol/grupo de 16 bits embebido en la cabecera CMD L2 o transportado por SXP"
      - "Una dirección IPv6 link-local"
      - "El número de VLAN nativa"
      - "El costo OSPF"
    answer: 0
    explain: "SGT etiqueta al usuario o servidor al autenticarse en ISE/802.1X permitiendo matrices SGACL independientes de la IP."
  - q: "¿Qué característica de TACACS+ (TCP 49) frente a RADIUS lo hace preferido para administración de dispositivos de red?"
    options:
      - "Cifra todo el cuerpo del paquete y separa Authentication, Authorization (por comando) y Accounting"
      - "Solo usa UDP 1812 sin cifrar la respuesta"
      - "No soporta accounting"
      - "Usa un único paquete combinado"
    answer: 0
    explain: "TACACS+ cifra el paquete completo sobre TCP 49 y autoriza granularmente cada comando CLI ejecutado."
---
## Para qué sirve este tema

Las listas de control de acceso (ACLs) basadas en IPs se vuelven inmanejables cuando los usuarios cambian de puerto o migran servidores entre racks, mientras que el tráfico sin cifrar entre switches o enlaces de fibra queda expuesto a interceptación física. La seguridad de infraestructura en CCNP ENCOR (`350-401`) integra cifrado a velocidad de cable en Capa 2 mediante **MACsec (IEEE 802.1AE)**, microsegmentación por roles con **Cisco TrustSec (SGT/SGACL)** y control administrativo comando a comando mediante **AAA con TACACS+**.

## Cifrado en Capa 2 (MACsec / MKA) y TrustSec SGT

A diferencia de IPsec (Capa 3) o TLS (Capa 4/7), **MACsec (IEEE 802.1AE)** cifra y autentica cada trama Ethernet **salto a salto (hop-by-hop)** directamente en los ASICs del switch a velocidad de línea (`1G–100G`) sin añadir latencia perceptible. Deja en claro únicamente las direcciones MAC origen y destino (necesarias para conmutar) y cifra EtherType, etiquetas VLAN opcionales, cabecera IP y payload, añadiendo un **ICV (Integrity Check Value)** de 16 bytes contra manipulación y ataques *replay*.

El protocolo de control **MKA (MACsec Key Agreement, IEEE 802.1X-2010)** autentica a los pares y deriva claves de cifrado dinámicas:
- **CAK y CKN:** credencial maestra compartida configurada como clave precompartida (PSK en *Switch-to-Switch MACsec*) o derivada dinámicamente tras autenticación 802.1X EAP-TLS (*Host-to-Switch*).
- **SAK (Security Association Key):** clave simétrica efímera (`GCM-AES-128` o `GCM-AES-256`) generada y rotada periódicamente por el nodo elegido como *Key Server* (menor `key-server priority` gana) sin interrumpir el enlace.

Por su parte, **Cisco TrustSec** sustituye las listas ACL dependientes de direcciones IP por un **Security Group Tag (SGT)** de 16 bits asignado al endpoint tras autenticarse mediante 802.1X o MAB contra **Cisco ISE**:
1. **Clasificación:** ISE asigna un SGT de rol (ej. `SGT 10 = Empleados`, `SGT 20 = Contratistas`, `SGT 50 = ERP`) o se aplica mapeo estático IP/VLAN-to-SGT.
2. **Propagación:** el SGT viaja incrustado en la cabecera L2 **CMD (Cisco MetaData)** entre switches compatibles, dentro de **VXLAN-GPO** (SD-Access) o mediante el protocolo **SXP (TCP `64999`)** a través de equipos L3 intermedios que no soportan CMD en hardware.
3. **Enforcement:** en el switch de egreso cercano al destino se evalúa la matriz **SGACL (Security Group ACL)** comparando `Source SGT` contra `Destination SGT`.

## AAA Granular: TACACS+ frente a RADIUS

| Característica | TACACS+ (Cisco / RFC 8907) | RADIUS (RFC 2865 / 2866) |
| :--- | :--- | :--- |
| **Transporte y puerto** | **TCP puerto `49`** | **UDP puertos `1812` / `1813`** |
| **Cifrado del paquete** | **Cifra todo el cuerpo del paquete** | Cifra únicamente el atributo `User-Password` |
| **Arquitectura AAA** | **Separa** Authentication, Authorization y Accounting | **Combina** Authentication y Authorization en `Access-Accept` |
| **Autorización por comando** | **Sí** (valida cada comando CLI contra ISE) | No nativo |
| **Caso de uso principal** | **Device Administration** (acceso SSH/CLI) | **Network Access** (802.1X, MAB, Wi-Fi, VPN) |

## Implementación y verificación en Cisco IOS-XE

```text
! --- 1. Switch-to-Switch MACsec con MKA PSK ---
key chain KC_MACSEC_UPLINK macsec
 key 01
  cryptographic-algorithm aes-256-cmac
  key-string 0123456789ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789ABCDEF
!
mka policy POL_MKA_256
 macsec-cipher-suite gcm-aes-256
 key-server priority 10
!
interface TenGigabitEthernet1/0/1
 macsec network-link
 mka policy POL_MKA_256
 mka pre-shared-key key-chain KC_MACSEC_UPLINK
!
! --- 2. AAA TACACS+ por comandos con fallback local ---
aaa new-model
tacacs server ISE_PRIMARY
 address ipv4 10.90.0.20
 key TACACS_SECRET_KEY
!
aaa group server tacacs+ GRP_TACACS
 server name ISE_PRIMARY
!
aaa authentication login VTY_AUTH group GRP_TACACS local
aaa authorization exec default group GRP_TACACS local
aaa authorization commands 15 default group GRP_TACACS local
aaa accounting commands 15 default start-stop group GRP_TACACS
!
line vty 0 4
 login authentication VTY_AUTH
 transport input ssh
```

Comandos de verificación para sesiones MKA, matriz TrustSec y estadísticas TACACS+:

```text
SW1# show macsec interface TenGigabitEthernet1/0/1
SW1# show mka sessions interface TenGigabitEthernet1/0/1 detail
SW1# show cts role-based permissions
SW1# show tacacs
```

## Propagación TrustSec SXP (TCP 64999) y Matriz SGACL

Cuando la red campus mezcla switches modernos con soporte hardware **Inline Tagging (CMD)** junto con routers WAN o firewalls intermedios que no entienden etiquetas SGT en la cabecera Ethernet, **Cisco TrustSec** mantiene la coherencia mediante **SXP (*Security Group Tag Exchange Protocol*)**:

```text
! Configurar SXP entre Switch de Acceso (Speaker) y Switch Core/Firewall (Listener)
cts sxp enable
cts sxp default source-ip 10.255.0.11
cts sxp connection peer 10.255.0.1 password default mode local speaker
!
! Definir política SGACL local sincronizada desde ISE (Deny SSH desde Contratistas a ERP)
ip access-list role-based SGACL_CONTRACTOR_TO_ERP
 deny tcp dst eq 22
 permit ip
!
cts role-based permissions from 20 to 50 SGACL_CONTRACTOR_TO_ERP
```

A diferencia de una ACL clásica dependiente de subredes IPv4/IPv6, cuando un contratista (`SGT 20`) cambia de VLAN o edificio, ISE reasigna su SGT dinámicamente tras 802.1X y la política **`20 -> 50`** continúa aplicando sin tocar una sola línea de configuración en los switches. Además, en enlaces WAN punto a punto sobre circuitos de operador que bloquean paquetes MKA EAPoL, se configura `macsec dot1q-in-clear 1` o modo **WAN MACsec** para preservar el EtherType transparente a través del proveedor.

## Errores comunes

- Configurar `key-string` (CAK) o `key 01` (CKN) distinto entre ambos extremos MACsec: MKA nunca derivará la misma SAK y el puerto bloqueará tráfico.
- Olvidar el método `local` de respaldo (y un usuario local `privilege 15 secret`) en `aaa authentication login`: si cae el servidor ISE, perderás acceso al equipo.
- Usar **RADIUS** esperando autorizar comandos CLI individuales: la autorización granular de comandos requiere **TACACS+**.
- Ignorar la sobrecarga de `32 bytes` (`SecTAG` + `ICV`, EtherType `0x88E5`) cuando el enlace MACsec atraviesa un proveedor MetroEthernet sin MTU ampliada ni transparencia L2.

## Checklist antes de avanzar

- [ ] Diferenciar **CAK/CKN** de **SAK** y explicar cómo **MKA** cifra tramas con IEEE 802.1AE.
- [ ] Describir clasificación SGT, propagación (CMD/VXLAN/SXP TCP `64999`) y enforcement SGACL en TrustSec.
- [ ] Justificar **TACACS+ (TCP 49)** para gestión de equipos frente a **RADIUS** para acceso 802.1X.
- [ ] Validar sesiones MKA y contadores TACACS+ con `show mka sessions` y `show tacacs`.
