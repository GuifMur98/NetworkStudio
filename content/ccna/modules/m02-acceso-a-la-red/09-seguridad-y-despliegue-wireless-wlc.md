---
title: "Arquitectura Wireless, Seguridad WPA2/WPA3 y Despliegue en WLC"
order: 9
duration: 45
objectives:
  - "Diferenciar APs autónomos frente a Lightweight APs (LAP) con túneles CAPWAP hacia un WLC (Topic 2.6 / 2.7)."
  - "Planificar canales no solapados en las bandas de 2.4 GHz (1, 6, 11) y 5 GHz."
  - "Comparar métodos de seguridad Wi-Fi (WPA2-PSK, WPA2-Enterprise 802.1X/RADIUS, WPA3 SAE) y configurar una WLAN en Cisco WLC GUI (Topic 2.9 / 5.9)."
examTopics: ["2.6", "2.7", "2.8", "2.9", "5.9"]
quiz:
  - q: "¿Cuáles son los tres canales que NO se solapan entre sí en la banda Wi-Fi de 2.4 GHz (20 MHz)?"
    options:
      - "Canales 1, 6 y 11"
      - "Canales 1, 2 y 3"
      - "Canales 3, 7 y 10"
      - "Canales 36, 40 y 44"
    answer: 0
    explain: "Cada canal de 2.4 GHz ocupa ~22 MHz de ancho mientras la separación entre centros es de solo 5 MHz; únicamente 1, 6 y 11 están libres de solapamiento co-canal."
  - q: "¿Qué protocolo y puertos UDP utiliza un Lightweight Access Point (LAP) para establecer el túnel de control y datos hacia el Wireless LAN Controller (WLC)?"
    options:
      - "CAPWAP (UDP puertos 5246 para control y 5247 para datos)"
      - "LACP (TCP puerto 179)"
      - "TACACS+ (TCP puerto 49)"
      - "SNMP (UDP puerto 161)"
    answer: 0
    explain: "CAPWAP (Control and Provisioning of Wireless Access Points) cifra el canal de control por DTLS en UDP 5246 y transporta las tramas de usuario en UDP 5247."
  - q: "¿Qué protocolo de intercambio criptográfico reemplaza la vulnerable fase 4-Way Handshake PSK en WPA3-Personal para resistir ataques de diccionario offline?"
    options:
      - "SAE (Simultaneous Authentication of Equals / Dragonfly)"
      - "TKIP con RC4"
      - "WEP con clave estática de 64 bits"
      - "MD5 Challenge"
    answer: 0
    explain: "WPA3 utiliza SAE (Simultaneous Authentication of Equals), ofreciendo Forward Secrecy e inmunidad ante captura de handshake para fuerza bruta offline."
  - q: "En un modo de despliegue WLC FlexConnect (H-REAP), ¿qué ocurre con el tráfico de usuarios en una sucursal si se cae el enlace WAN hacia el WLC central?"
    options:
      - "Los APs continúan conmutando el tráfico WLAN localmente en modo Standalone sin desconectar la sucursal."
      - "Todos los usuarios quedan desconectados hasta que vuelva el WLC."
      - "El switch central asume el control CAPWAP automáticamente."
      - "La banda de 5 GHz se apaga pero 2.4 GHz sigue operando."
    answer: 0
    explain: "FlexConnect permite conmutación local de paquetes y autenticación local de respaldo en sucursales remotas cuando el túnel CAPWAP al WLC central se interrumpe."
---

## Para qué sirve este tema

Las redes empresariales modernas operan con controladores inalámbricos (**Cisco WLC / Catalyst 9800**). El examen CCNA evalúa con gran detalle la separación de planos con **CAPWAP**, el diseño de celdas RF sin interferencias y la transición de seguridad hacia **WPA2-Enterprise** y **WPA3**.

## 1. Arquitectura Split-MAC y CAPWAP

En una arquitectura basada en controlador:
- **El AP (Lightweight AP)** gestiona tareas en tiempo real (transmisión RF, Beacons, Probe Responses, cifrado inalámbrico).
- **El WLC** centraliza políticas, autenticación 802.1X, roaming entre APs, ajuste automático de potencia/canales (**RRM**) y perfiles QoS.
- **CAPWAP**: Crea dos túneles UDP entre el AP y el WLC:
  - **Control (`UDP 5246`)**: Protegido obligatoriamente con **DTLS**.
  - **Data (`UDP 5247`)**: Encapsula tramas Wi-Fi hacia la interfaz dinámica/VLAN correspondiente en el WLC.
- El puerto del switch donde se conecta un Lightweight AP se configura normalmente en **modo Access** en la VLAN de gestión de APs (a diferencia de un AP autónomo con múltiples VLANs locales o un AP FlexConnect en modo local switching, que usa **Trunk**).

## 2. Seguridad Inalámbrica: WPA2 vs WPA3

| Modo | Autenticación | Cifrado | Uso Recomendado |
| :--- | :--- | :--- | :--- |
| **WPA2-Personal (PSK)** | Clave precompartida única | AES-CCMP | Redes pequeñas o invitados básicos |
| **WPA2-Enterprise** | **802.1X / EAP** contra servidor **RADIUS** | AES-CCMP | Redes corporativas con usuario/certificado individual |
| **WPA3-Personal** | **SAE** (inmune a fuerza bruta offline) | AES-GCMP / CCMP | Estándar actual para redes domésticas/PyME |
| **WPA3-Enterprise** | 802.1X / EAP con suite criptográfica 192-bit opcional | AES-GCMP-256 | Entornos gubernamentales y alta seguridad |

## 3. Flujo de Creación de una WLAN en WLC GUI

1. **Controller > Interfaces**: Crear interfaz dinámica (`VLAN 20`) apuntando a la subred de usuarios y su gateway.
2. **Security > AAA > RADIUS**: Registrar IP y *Shared Secret* del servidor RADIUS (si es Enterprise).
3. **WLANs > Create New**: Definir **Profile Name** y **SSID**, asociarlo a la interfaz dinámica creada.
4. **Security Tab**: Seleccionar Layer 2 Security (`WPA+WPA2` o `WPA3`) y Policy (`PSK` o `802.1X`).
5. **Advanced Tab**: Habilitar **FlexConnect Local Switching** si es una sede remota tras enlaces WAN.
