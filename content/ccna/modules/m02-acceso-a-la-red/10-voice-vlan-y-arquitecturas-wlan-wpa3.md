---
title: "Voice VLAN, LLDP-MED y Arquitecturas Wireless WPA3 / FlexConnect"
order: 10
duration: 45
objectives:
  - "Configurar puertos de acceso Cisco con Data VLAN + Voice VLAN usando etiquetado 802.1Q especial y QoS CoS."
  - "Diferenciar modos de despliegue de Access Points Cisco: Local Mode vs FlexConnect (Split-MAC en sucursales)."
  - "Comparar seguridad WLAN moderna: WPA2 frente a WPA3-Personal (SAE) y WPA3-Enterprise (GCMP-256)."
examTopics: ["2.1", "2.6", "2.7", "2.8", "2.9"]
lab: "lab-38-voice-vlan-lldp-stp-hardening"
quiz:
  - q: "¿Cómo viajan normalmente las tramas de voz y datos en un puerto conectado a un teléfono IP Cisco con un PC detrás?"
    options:
      - "Voz etiquetada 802.1Q en la Voice VLAN y datos del PC sin etiqueta en la VLAN de acceso"
      - "Ambos tráficos sin etiqueta en la VLAN 1"
      - "Datos etiquetados y voz sin etiqueta siempre"
      - "Requiere configurar switchport mode trunk en todos los puertos de escritorio"
    answer: 0
    explain: "El switch anuncia la Voice VLAN por CDP/LLDP-MED al teléfono; el teléfono etiqueta su voz 802.1Q con CoS 5 y reenvía los datos del PC sin etiqueta en la access VLAN."
  - q: "¿Qué protocolo abierto IEEE negocia Voice VLAN y requerimientos PoE con teléfonos IP de fabricantes distintos a Cisco?"
    options:
      - "LLDP / LLDP-MED"
      - "VTPv3"
      - "DTP"
      - "PAgP"
    answer: 0
    explain: "LLDP-MED (IEEE 802.1AB) es el estándar multi-vendor equivalente al CDP propietario de Cisco para telefonía y PoE."
  - q: "¿Qué modo de Access Point Cisco permite conmutar tráfico local en sucursales si cae el enlace WAN hacia el WLC central?"
    options:
      - "FlexConnect Mode (local switching / standalone fallback)"
      - "Sniffer Mode"
      - "Rogue Detector Mode"
      - "Bridge Monitor Mode"
    answer: 0
    explain: "FlexConnect mantiene el túnel CAPWAP al WLC para gestión, pero si se pierde la WAN continúa conmutando clientes localmente en la sede remota."
  - q: "¿Qué mejora criptográfica introduce WPA3-Personal frente a ataques offline por diccionario de WPA2-PSK?"
    options:
      - "Simultaneous Authentication of Equals (SAE / Dragonfly handshake) con Forward Secrecy"
      - "Uso de cifrado WEP-128 dinámico"
      - "Envío de la clave precompartida en texto claro por beacon"
      - "Uso exclusivo de TKIP en 2.4 GHz"
    answer: 0
    explain: "SAE reemplaza el 4-way handshake estático con intercambio resistente a captura offline y Forward Secrecy."
---
## Para qué sirve este tema

En las oficinas modernas un mismo cable UTP conectado a la roseta de escritorio alimenta por **PoE** un teléfono IP y, a través del switch interno de dos puertos del propio teléfono, conecta la estación de trabajo del usuario sin tender un segundo cableado. Al mismo tiempo, las redes inalámbricas combinan modos de despliegue **Local** y **FlexConnect** sobre túneles CAPWAP y migran hacia la seguridad **WPA3** y **PMF**. Dominar ambos escenarios es clave en el Dominio 2.0 del examen CCNA 200-301 v1.1.

## Voice VLAN, etiquetado 802.1Q y LLDP-MED

Cuando un teléfono IP comparte el puerto del switch con un PC conectado detrás de él, el enlace transporta **dos VLANs distintas**, pero **no** se configura como `switchport mode trunk` tradicional (lo cual expondría todas las VLANs al PC y habilitaría ataques de VLAN hopping). En su lugar se configura el puerto en `switchport mode access` añadiendo una **Voice VLAN**:

| Flujo de tráfico | VLAN asignada | Etiquetado 802.1Q | Prioridad CoS | Protocolo de negociación |
| :--- | :--- | :--- | :---: | :--- |
| **Voz IP (Teléfono)** | Voice VLAN (ej. `VLAN 20`) | **Etiquetada** con ID 20 | `5` (EF / Voz) | **CDP** (Cisco) o **LLDP-MED** (abierto) |
| **Datos (PC detrás del teléfono)** | Access VLAN (ej. `VLAN 10`) | **Sin etiqueta** (*untagged*) | `0` (Best Effort) | No requiere descubrimiento |

El proceso ocurre automáticamente al conectar el teléfono: el switch envía tramas **CDP** o **LLDP-MED** (estándar IEEE 802.1AB con extensiones para telefonía) anunciando el ID de la Voice VLAN y negociando el consumo PoE exacto. El teléfono etiqueta sus paquetes VoIP con el tag 802.1Q de voz y marca el campo **CoS = 5** para priorizar audio en colas QoS, mientras deja pasar sin etiqueta las tramas del PC hacia la Access VLAN.

```text
SW1(config)# vlan 10
SW1(config-vlan)# name DATOS
SW1(config)# vlan 20
SW1(config-vlan)# name VOZ
SW1(config-vlan)# exit

SW1(config)# lldp run
SW1(config)# interface GigabitEthernet0/1
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
SW1(config-if)# switchport voice vlan 20
SW1(config-if)# spanning-tree portfast
SW1(config-if)# spanning-tree bpduguard enable
SW1(config-if)# mls qos trust cos
```

Para comprobar tanto la asignación dual de VLANs como la negociación con el teléfono ejecuta:

```text
SW1# show interfaces GigabitEthernet0/1 switchport
Name: Gi0/1
Switchport: Enabled
Administrative Mode: static access
Operational Mode: static access
Access Mode VLAN: 10 (DATOS)
Voice VLAN: 20 (VOZ)
```

Observa que `Operational Mode` permanece en `static access`, confirmando que el puerto acepta un único PC sin etiqueta en VLAN 10 y tráfico de voz etiquetado en VLAN 20.

## Modos de Access Points y túneles CAPWAP

En una arquitectura inalámbrica controlada por WLC, los puntos de acceso ligeros (LAP) establecen túneles **CAPWAP** (`UDP 5246` control cifrado con DTLS y `UDP 5247` datos) y pueden operar en distintos modos según la topología:

- **Local Mode (predeterminado)**: El AP atiende clientes SSID y envía **100 % del tráfico de usuario** encapsulado por CAPWAP hasta el WLC en el campus central. Simplifica la inspección centralizada y solo requiere un puerto `access` hacia el AP.
- **FlexConnect Mode (antes H-REAP)**: Pensado para **sucursales conectadas por WAN**. El WLC mantiene la gestión por CAPWAP, pero el AP conmuta el tráfico local directamente hacia el switch de la sede (*Local Switching*) evitando enviar datos locales ida y vuelta por la WAN. Si el enlace WAN cae, pasa a modo *Standalone* y mantiene conectados a los usuarios ya autenticados o mediante autenticación local.
- **Monitor / Sniffer / Rogue Detector**: Modos dedicados donde el AP no atiende clientes; escanea canales RF en busca de interferencias, captura tramas 802.11 hacia Wireshark o escucha tramas Ethernet y RF para localizar puntos de acceso no autorizados conectados a la red cableada.

## Seguridad WLAN moderna: WPA2, WPA3-SAE y PMF

El salto de **WPA2** a **WPA3** corrige debilidades históricas del protocolo Wi-Fi:

- **WPA2-Personal / Enterprise**: Emplea cifrado **AES-CCMP**. Aunque es seguro frente a descifrado directo del tráfico, la variante **PSK** permite que un atacante capture el *4-Way Handshake* inicial y ejecute ataques de diccionario offline contra la contraseña.
- **WPA3-Personal (SAE)**: Reemplaza el intercambio PSK por **Simultaneous Authentication of Equals (Dragonfly)**, negociando claves únicas por sesión con **Forward Secrecy**, lo que vuelve inútiles los ataques de fuerza bruta offline aunque se capture la negociación.
- **PMF (Protected Management Frames — IEEE 802.11w)**: Obligatorio en WPA3. Autentica y protege tramas de gestión como *Deauthentication* y *Disassociation*, neutralizando ataques clásicos de denegación de servicio Wi-Fi.
- **WPA3-Enterprise**: Mantiene autenticación **802.1X / EAP** contra servidor **RADIUS/ISE** e introduce el modo opcional de alta seguridad **192-bit (CNSA)** basado en **AES-GCMP-256** y HMAC-SHA-384.

## Errores comunes

- **Configurar `switchport mode trunk` en escritorios con teléfonos IP**: Permite al usuario final recibir tráfico de cualquier VLAN permitida o lanzar ataques DTP/VLAN hopping; utiliza siempre `switchport mode access` + `switchport voice vlan`.
- **Omitir `lldp run` en switches con teléfonos de otros fabricantes**: Teléfonos Polycom, Yealink o Avaya no entienden CDP propietario; sin LLDP activo quedan atrapados en la VLAN de datos.
- **Olvidar configurar puerto `trunk` hacia un AP FlexConnect con Local Switching**: A diferencia de un AP en modo Local, el AP FlexConnect entrega tramas etiquetadas directamente al switch de la sucursal y necesita un troncal 802.1Q.
- **Bloquear UDP `5246` o `5247` en firewalls entre sucursales y WLC**: Impide el registro CAPWAP o corta las sesiones de clientes en modo Local.

## Checklist antes de avanzar

- [ ] Configuro `switchport access vlan` y `switchport voice vlan` sobre puertos en modo `access` con `portfast`.
- [ ] Activo `lldp run` y comprendo el papel de CDP / LLDP-MED para voz, VLAN y PoE.
- [ ] Verifico `Access Mode VLAN` y `Voice VLAN` mediante `show interfaces interfaz switchport`.
- [ ] Diferencio **Local Mode** frente a **FlexConnect Mode** y sus requisitos en el puerto del switch.
- [ ] Explico cómo **WPA3-SAE** y **PMF (802.11w)** mitigan cracking offline y ataques de desautenticación.
