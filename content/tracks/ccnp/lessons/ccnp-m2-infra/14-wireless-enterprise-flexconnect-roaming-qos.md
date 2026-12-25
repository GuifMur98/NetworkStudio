---
title: "Wireless Enterprise CCNP: Roaming L2/L3, AireOS vs 9800, QoS y RF"
order: 14
duration: 40
objectives:
  - "Analizar el roaming Layer 2 intra-controlador y Layer 3 inter-controlador (Mobility Anchor y Foreign), RSSI/SNR y el proceso CAPWAP Join con Option 43."
  - "Comprender el handshake EAPOL de 4 vías (WPA2/WPA3-Enterprise), la autenticación WebAuth y los perfiles QoS inalámbricos (Platinum/Gold/Silver/Bronze)."
examTopics: ["ENCOR-2.4", "CCNA-2.7"]
quiz:
  - q: "En roaming Layer 3 inter-WLC (entre subredes distintas), ¿qué túnel mantiene la dirección IP original del cliente móvil?"
    options:
      - "Túnel EoIP / CAPWAP de movilidad entre WLC Anchor y Foreign Controller"
      - "MPLS Label 16"
      - "GRE hacia ISP externo"
      - "Trunk 802.1Q nativo"
    answer: 0
    explain: "El cliente permanece anclado (Anchor) al controlador original mediante un túnel de movilidad hasta renovar sesión."
  - q: "¿Qué algoritmo RRM de Cisco ajusta automáticamente la potencia de transmisión de los APs ante fallos o interferencias vecinas?"
    options:
      - "TPC (Transmit Power Control)"
      - "DCA (Dynamic Channel Assignment)"
      - "CHD (Coverage Hole Detection)"
      - "CDP"
    answer: 0
    explain: "TPC regula la potencia de radio para minimizar interferencia co-canal mientras DCA elige los canales óptimos."
  - q: "¿Qué perfil QoS del WLC prioriza voz en tiempo real mapeando WMM Voice (AC_VO) y DSCP EF (46)?"
    options:
      - "Platinum"
      - "Gold"
      - "Silver"
      - "Bronze"
    answer: 0
    explain: "Los perfiles Cisco ordenan de menor a mayor: Bronze (Background), Silver (Best Effort), Gold (Video) y Platinum (Voice/EF)."
  - q: "¿Qué estándar IEEE implementa roaming rápido (Fast BSS Transition) reduciendo el tiempo de re-autenticación 802.1X a < 50 ms?"
    options:
      - "802.11r"
      - "802.11b"
      - "802.3af"
      - "802.1D"
    answer: 0
    explain: "IEEE 802.11r (FT) permite intercambiar claves antes o durante la transición de AP evitando latencia de voz/video."
---
## Para qué sirve este tema

En un campus o red distribuida de sucursales, las llamadas VoIP Wi-Fi y terminales corporativos necesitan desplazarse entre puntos de acceso sin cortes ni pérdida de IP, incluso si falla la WAN hacia el controlador central. En CCNP ENCOR (`350-401`), dominar la arquitectura inalámbrica exige entender el **roaming Layer 2 y Layer 3**, el modo **FlexConnect** en sucursales, el modelo basado en etiquetas de **Cisco Catalyst 9800 (IOS-XE)**, la automatización RF (**RRM**) y el mapeo de QoS entre **WMM (802.11e)** y **DSCP**.

## Roaming L2/L3 y FlexConnect en sucursales remotas

Cuando un cliente se mueve entre dos APs del mismo controlador Catalyst 9800 (o en la misma VLAN dentro del **Mobility Group**), ocurre un **Roaming Layer 2**: conserva su IP y actualiza su asociación al nuevo AP. Con seguridad 802.1X/EAP, el estándar **IEEE 802.11r (Fast BSS Transition)** pre-negocia claves bajando el tiempo de transición por debajo de `50 ms`.

Si el cliente salta hacia un AP en otra subred y otro controlador (**Roaming Layer 3 Inter-Controller**), el controlador original actúa como **Anchor Controller** y el nuevo como **Foreign Controller**, estableciendo un **túnel de movilidad (CAPWAP / EoIP)** para encapsular el tráfico y preservar la IP original del cliente.

En sucursales conectadas por WAN al WLC central, **Cisco FlexConnect** sustituye el *Central Switching* del modo Local: con **FlexConnect Local Switching**, el AP entrega el tráfico corporativo directamente hacia las VLANs del switch local y solo envía paquetes de control **CAPWAP (`UDP 5246`)** al WLC. Si la WAN cae (**Standalone Mode**), el AP sigue autenticando clientes mediante **FlexConnect Local Auth**.

## Catalyst 9800 (IOS-XE), RRM y perfiles QoS Wireless

Frente a AireOS, **Catalyst 9800** organiza cada AP mediante tres etiquetas: **Policy Tag** (WLANs, VLAN y QoS), **Site Tag** (ubicación y perfil FlexConnect) y **RF Tag** (perfiles de radio).

| Tecnología / Perfil | Ámbito | Funcionamiento y valores clave |
| :--- | :--- | :--- |
| **DCA (Dynamic Channel Assignment)** | RRM (Canales) | Elige canales no solapados (`1, 6, 11` en 2.4 GHz; `20/40/80 MHz` y **DFS** en 5 GHz) evitando interferencia |
| **TPC (Transmit Power Control)** | RRM (Potencia) | Regula la potencia TX en dBm para evitar celdas excesivas y compensar APs caídos |
| **CHD (Coverage Hole Detection)** | RRM (Cobertura) | Detecta baja relación SNR/RSSI y eleva potencia en APs cercanos |
| **Perfil QoS Platinum** | QoS WMM | Máxima prioridad para **Voz**: `WMM Voice (AC_VO)` con techo **DSCP `EF` (`46`)** |
| **Perfil QoS Gold** | QoS WMM | Prioridad alta para **Vídeo**: `WMM Video (AC_VI)` con techo **DSCP `AF41` (`34`)** |
| **Perfil QoS Silver / Bronze** | QoS WMM | **Best Effort (`AC_BE`, `0`)** para datos y **Background (`AC_BK`, `CS1`)** para invitados |

Para mantener la prioridad extremo a extremo, debe existir simetría entre **802.11e UP** en el aire, la cabecera externa **CAPWAP DSCP** y el paquete interno **IP DSCP** (RFC 8325).

## Configuración y verificación en Catalyst 9800 (IOS-XE)

```text
! --- Policy Profile con FlexConnect Local Switching y QoS Platinum ---
wireless profile policy POL_CORP_FLEX
 no central switching
 no central authentication
 no central dhcp
 vlan 20
 qos-map trust-dscp-upstream
 service-policy input platinum-up
 service-policy output platinum
 no shutdown
!
! --- Site Tag y perfil FlexConnect ---
wireless profile flex FLEX_SUCURSAL
 local-auth eap-fast
 native-vlan-id 10
 vlan-name CORP_DATA
  vlan-id 20
!
wireless tag site SITE_SUCURSAL_01
 flex-profile FLEX_SUCURSAL
 no local-site
!
! --- Verificacion operativa ---
C9800# show wireless client summary
C9800# show wireless mobility summary
C9800# show ap summary
C9800# show wireless profile flex summary
```

## Túneles de Movilidad, CleanAir y Radio Resource Management (RRM)

Cuando ocurre **Roaming Layer 3 (Inter-Controller)** entre un controlador **Foreign** y un **Anchor**, los controladores Cisco intercambian mensajes de señalización y túneles de datos mediante **CAPWAP Mobility** (o **EoIP / IP Proto 97** en AireOS heredado; **UDP puerto `16666`** en el plano de control y datos de movilidad en Catalyst 9800 IOS-XE). Todos los controladores que intercambian clientes sin corte deben pertenecer al mismo **Mobility Group Name** y tener configuradas sus direcciones IP/MAC mutuas en la lista de movilidad.

### Mitigación RF Avanzada: CleanAir, Band Select y Rogue Containment
- **Cisco CleanAir (ASIC dedicado):** Analiza el espectro físico a nivel hardware para clasificar fuentes de interferencia **no-Wi-Fi** (cámaras analógicas de 2.4 GHz, microondas, transmisores Bluetooth, jammers) y calcula un **Air Quality Index (AQI)** disparando cambios proactivos de canal en RRM antes de que los usuarios pierdan paquetes.
- **Band Select:** Retrasa levemente las respuestas *Probe Response* en 2.4 GHz para incentivar que clientes de doble banda (*dual-band*) se asocien automáticamente a **5 GHz / 6 GHz** donde hay menos congestión.
- **Rogue AP Detection & Containment:** Clasifica puntos de acceso no autorizados conectados a la red cableada usando correlaciones RLDP/SwitchPort Tracing; la contención inalámbrica por *Deauth* debe reservarse estrictamente a zonas privadas para no interferir legalmente con redes vecinas.

### Comparativa Operativa AireOS vs Catalyst 9800 (IOS-XE)
| Aspecto | Cisco AireOS (5520 / 8540) | Cisco Catalyst 9800 (IOS-XE) |
| :--- | :--- | :--- |
| **Sistema Operativo** | Propietario monolítico AireOS | **IOS-XE** modular con modelo **YANG/NETCONF/RESTCONF** |
| **Estructura hacia APs** | *AP Groups* + *Interface Groups* + *FlexConnect Groups* | **3 Etiquetas independientes**: *Policy Tag*, *Site Tag* y *RF Tag* |
| **Alta Disponibilidad** | SSO Active/Standby con puerto RP | **SSO** + **In-Service Software Upgrade (ISSU)** y patching en caliente |

## Métricas RF (RSSI/SNR), CAPWAP Join (Option 43), EAPOL 4-Way y WebAuth

El diseño y resolución de problemas en redes Wi-Fi empresariales (ENCOR `3.3` y `5.4`) requiere evaluar la salud de la capa física y el flujo completo de registro de APs y autenticación de clientes:

- **RSSI y SNR:** El **RSSI (*Received Signal Strength Indicator*)** mide en dBm la potencia recibida; para voz VoWLAN y datos críticos se diseña con borde de celda de **-65 dBm a -67 dBm**. El **SNR (*Signal-to-Noise Ratio*)** calcula en dB la diferencia entre la señal útil y el piso de ruido (`Noise Floor`, típicamente `-92 dBm`), exigiendo **SNR >= 20–25 dB** para mantener modulaciones altas (MCS) y evitar retransmisiones.
- **CAPWAP Discovery, DHCP Option 43 y Join:** Al encenderse, el AP ligero obtiene IP por DHCP y envía *CAPWAP Discovery Request* en este orden: broadcast en subred local, caché NVRAM de WLC previos, **DHCP Option 43** (formato TLV hexadecimal `f1` + longitud + IP del WLC, ej. `f104.0a63.000a` para `10.99.0.10`), resolución DNS `CISCO-CAPWAP-CONTROLLER.<dominio>` y lista estática. Tras elegir WLC, negocian túnel **DTLS (`UDP 5246`)**, completan **CAPWAP Join Request/Response** verificando certificado MIC/SSC, descargan imagen si difiere y reciben configuración.
- **EAPOL 4-Way Handshake (802.1X / 802.11i):** Tras el éxito de EAP (`EAP-Success`), el servidor RADIUS entrega la clave maestra **MSK/PMK** al WLC/AP. Luego, mediante cuatro tramas **EAPOL-Key**: (1) el AP envía `ANonce`; (2) el cliente genera `SNonce`, deriva la **PTK (*Pairwise Transient Key*)** y responde con `SNonce` + **MIC**; (3) el AP verifica el MIC, entrega la **GTK (*Group Temporal Key*)** cifrada para broadcast/multicast; (4) el cliente confirma e instala las claves activando el cifrado **AES-CCMP / GCMP**.
- **WebAuth (Local vs Central):** Para portales cautivos de invitados sin 802.1X, el cliente recibe IP primero con una ACL **pre-auth** restrictiva (solo DHCP/DNS/HTTP hacia el portal) y es redirigido vía HTTPS a una página de login. En **Local WebAuth (LWA)** el WLC aloja el portal; en **Central WebAuth (CWA)** un servidor externo como **Cisco ISE** autentica al usuario y envía un **CoA (*Change of Authorization*)** RADIUS al WLC/switch para aplicar el perfil definitivo.

## Errores comunes

- Configurar canales de `80 MHz` o `160 MHz` en 5 GHz dentro de oficinas densas: agota los canales no solapados disponibles y dispara la interferencia co-canal.
- Habilitar canales **DFS** cerca de radares sin canales de respaldo: al detectar radar, el AP evacúa el canal durante 30 minutos cortando clientes.
- Desplegar APs **FlexConnect Local Switching** sin configurar el puerto del switch como **Trunk 802.1Q** con las VLANs locales y la VLAN de gestión como Native.
- Asignar perfil **Bronze** en un SSID con telefonía VoIP: el WLC degradará el techo DSCP de los paquetes a `CS1`/`AF11`.

## Checklist antes de avanzar

- [ ] Diferenciar **Roaming L2** frente a **Roaming L3 (Anchor / Foreign)** y el rol de `802.11r`.
- [ ] Explicar cuándo usar **Local Mode** frente a **FlexConnect** (Local Switching + Standalone).
- [ ] Describir la función de **DCA**, **TPC** y **CHD** dentro de RRM.
- [ ] Mapear los perfiles **Platinum**, **Gold**, **Silver** y **Bronze** con sus clases WMM y DSCP.
