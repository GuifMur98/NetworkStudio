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

Las redes inalámbricas corporativas no se administran punto de acceso por punto de acceso, sino mediante controladores centralizados (**Cisco WLC / Catalyst 9800**). En el examen CCNA 200-301 v1.1 se evalúan en profundidad la arquitectura **Split-MAC** con túneles **CAPWAP**, el diseño de celdas RF sin interferencias en 2.4 GHz y 5 GHz, las diferencias criptográficas entre **WPA2** y **WPA3**, y el flujo completo para aprovisionar una WLAN segura desde el controlador y el switch de acceso.

## Arquitectura Split-MAC, CAPWAP y diseño de canales RF

En una infraestructura basada en controlador, las funciones 802.11 se dividen entre el **Lightweight AP (LAP)** y el **WLC**:

- **El AP (plano en tiempo real)**: Gestiona transmisión y recepción RF, emisión de *Beacons*, respuestas a *Probe Requests*, acuses de recibo MAC y cifrado/descifrado inalámbrico de tramas 802.11.
- **El WLC (plano de gestión y control)**: Centraliza autenticación 802.1X, políticas de seguridad y QoS, roaming rápido entre APs, detección de APs intrusos y **RRM (Radio Resource Management)** para ajustar dinámicamente canales y potencia de transmisión.

Ambos dispositivos se comunican mediante **CAPWAP (Control and Provisioning of Wireless Access Points)** creando dos túneles UDP:
- **CAPWAP Control (`UDP 5246`)**: Protegido obligatoriamente mediante cifrado **DTLS** para intercambiar configuración, estadísticas y gestión.
- **CAPWAP Data (`UDP 5247`)**: Encapsula las tramas de los clientes inalámbricos desde el AP hasta la interfaz dinámica/VLAN correspondiente en el WLC (o sin DTLS por defecto para optimizar latencia).

Respecto a la planificación de radiofrecuencia (RF): en **2.4 GHz**, cada canal de 20 MHz ocupa unos 22 MHz reales mientras los centros se separan cada 5 MHz; por ello **únicamente los canales 1, 6 y 11** no se solapan entre sí en Norteamérica y la mayoría de despliegues estándar. En **5 GHz** existen más de 20 canales de 20 MHz no solapados (como 36, 40, 44, 48 y canales DFS), lo que permite enlaces más limpios, mayor ancho de banda y menor interferencia co-canal.

## Seguridad inalámbrica: WPA2 frente a WPA3

| Modo de seguridad | Autenticación / Intercambio | Cifrado de datos | Escenario recomendado |
| :--- | :--- | :--- | :--- |
| **WPA2-Personal (PSK)** | Clave precompartida + 4-Way Handshake | AES-CCMP | Dispositivos heredados IoT o redes pequeñas sin RADIUS |
| **WPA2-Enterprise** | **802.1X / EAP** validado en servidor **RADIUS** | AES-CCMP | Redes corporativas con identidad por usuario o certificado |
| **WPA3-Personal** | **SAE (Simultaneous Authentication of Equals)** | AES-GCMP / CCMP | Estándar actual PyME/hogar; inmune a cracking offline |
| **WPA3-Enterprise** | 802.1X / EAP (suite **CNSA 192-bit** opcional) | AES-GCMP-256 | Organizaciones de alta seguridad, banca y sector público |

**WPA3-Personal** sustituye el antiguo intercambio PSK por **SAE (Dragonfly)**, aportando *Forward Secrecy* e inmunidad frente a capturas pasivas del 4-Way Handshake para ataques de diccionario offline. Además exige **PMF (Protected Management Frames, IEEE 802.11w)**, impidiendo ataques de desautenticación falsificada (*deauth flood*).

## Flujo de creación de WLAN en WLC GUI y preparación en switch

Para desplegar una WLAN corporativa en un Cisco WLC AireOS se sigue este orden:

1. **Controller > Interfaces**: Crear una interfaz dinámica asociada al VLAN ID de usuarios (por ejemplo `VLAN 20`) con su IP, máscara, *default gateway* y puerto físico asignado al trunk.
2. **Security > AAA > RADIUS > Authentication**: Registrar la dirección IP y *Shared Secret* del servidor RADIUS/ISE (si se usará WPA2/WPA3-Enterprise).
3. **WLANs > Create New**: Asignar *Profile Name* y **SSID**, activar el estado `Enabled` y vincular la WLAN a la interfaz dinámica creada.
4. **Security Tab (Layer 2 y AAA Servers)**: Elegir `WPA+WPA2` o `WPA3`, habilitar **AES** y seleccionar **PSK** o **802.1X** apuntando al servidor RADIUS.
5. **Advanced Tab**: Activar **FlexConnect Local Switching** si el AP opera en una sucursal remota tras un enlace WAN.

En el switch de acceso y la consola CLI del WLC:

```text
! Puerto de switch hacia un Lightweight AP en modo Local (solo necesita Access en VLAN de APs)
SW1(config)# interface GigabitEthernet0/1
SW1(config-if)# description Enlace hacia Lightweight AP
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
SW1(config-if)# spanning-tree portfast

! Puerto de switch hacia el WLC (Trunk 802.1Q transportando gestión y VLANs de WLANs)
SW1(config)# interface GigabitEthernet0/24
SW1(config-if)# description Trunk hacia WLC Distribution Port
SW1(config-if)# switchport trunk encapsulation dot1q
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport trunk allowed vlan 10,20,99

! Verificación rápida en consola CLI del Cisco WLC
(Cisco Controller) > show ap summary
(Cisco Controller) > show wlan summary
(Cisco Controller) > show client summary
```

## Errores comunes

- **Configurar como Trunk el puerto de un AP Lightweight en modo Local**: En modo Local, todo el tráfico del cliente viaja encapsulado por CAPWAP (`UDP 5247`) hasta el WLC, por lo que el puerto del switch solo necesita modo `access` en la VLAN de gestión de APs (únicamente un AP autónomo o un AP FlexConnect con *Local Switching* requiere `trunk`).
- **Elegir canales intermedios como 3, 4 u 8 en 2.4 GHz**: Causan interferencia de canal adyacente, degradando el SNR mucho más que compartir ordenadamente los canales `1`, `6` y `11`.
- **Olvidar asociar la WLAN a su interfaz dinámica correcta**: La WLAN aparece visible en el aire, pero los clientes fallan en DHCP porque quedan mapeados a la interfaz Management.
- **Usar PSK compartida en entornos corporativos grandes**: Impide revocar el acceso a un empleado específico sin cambiar la contraseña en toda la empresa; en producción debe usarse 802.1X/RADIUS.

## Checklist antes de avanzar

- [ ] Diferencio las tareas en tiempo real del AP frente a las funciones centralizadas del WLC.
- [ ] Recuerdo los puertos UDP de CAPWAP (`5246` control DTLS y `5247` datos).
- [ ] Planifico celdas RF en 2.4 GHz exclusivamente con canales `1`, `6` y `11`.
- [ ] Comparo WPA2-PSK, WPA2-Enterprise (802.1X/RADIUS), WPA3-SAE y PMF (`802.11w`).
- [ ] Configuro correctamente puertos `access` (AP Local) frente a puertos `trunk` (WLC / FlexConnect).
