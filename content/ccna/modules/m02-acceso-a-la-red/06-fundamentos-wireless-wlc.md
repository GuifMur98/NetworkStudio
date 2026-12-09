---
title: "Fundamentos de redes inalámbricas (WLAN y WLC)"
order: 6
duration: 45
objectives:
  - "Describir los principios de RF, bandas de 2.4 GHz, 5 GHz y 6 GHz, canales y estándares 802.11."
  - "Comparar arquitecturas de Access Points autónomos vs basados en controlador (WLC y CAPWAP)."
examTopics: ["2.6", "2.7", "2.8", "2.9"]
quiz:
  - q: "¿Cuál es una desventaja notable de la banda inalámbrica de 2.4 GHz respecto a la de 5 GHz?"
    options:
      - "Solo tiene 3 canales no superpuestos (1, 6 y 11) y sufre mayor congestión e interferencia."
      - "No puede atravesar paredes de cartón yeso."
      - "Requiere antenas parabólicas de microondas obligatorias."
      - "No es compatible con ningún dispositivo móvil actual."
    answer: 0
    explain: "La banda de 2.4 GHz solo cuenta con tres canales sin interferencia (1, 6 y 11) y tiene menor espectro disponible que 5 GHz y 6 GHz."
  - q: "¿Qué protocolo de túnel utilizan los APs Lightweight para comunicarse y reenviar tráfico al WLC?"
    options:
      - "CAPWAP (Control and Provisioning of Wireless Access Points)"
      - "GRE (Generic Routing Encapsulation)"
      - "IPsec ESP"
      - "L2TPv3"
    answer: 0
    explain: "CAPWAP encapsula tanto el plano de control (UDP 5246) como el plano de datos (UDP 5247) entre los APs y el WLC."
  - q: "¿Cuál es la función de la arquitectura Split-MAC en redes Wi-Fi empresariales?"
    options:
      - "Divide las funciones MAC: el AP maneja funciones en tiempo real (beacons, ACKs) y el WLC maneja gestión y autenticación."
      - "Divide la dirección MAC de los clientes en dos direcciones IP."
      - "Asigna dos tarjetas de red a cada teléfono móvil."
      - "Elimina el cifrado WPA3."
    answer: 0
    explain: "Split-MAC reparte tareas: las funciones inmediatas de RF las ejecuta el AP ligero, y las funciones de política, roaming y autenticación residen en el WLC."
  - q: "¿Qué mecanismo de seguridad inalámbrico empresarial utiliza un servidor RADIUS para autenticación 802.1X?"
    options:
      - "WPA2 / WPA3 Enterprise"
      - "WPA2 Personal (Pre-Shared Key)"
      - "WEP de 64 bits"
      - "Open System Authentication"
    answer: 0
    explain: "WPA Enterprise emplea autenticación 802.1X con credenciales individuales validadas contra un servidor RADIUS (ej. Cisco ISE)."
---

## Para qué sirve este tema

Las redes inalámbricas (WLAN) son hoy el método principal de conectividad de los usuarios en empresas, universidades y hospitales. Para el examen CCNA, un ingeniero debe dominar la física de radiofrecuencia (RF), los estándares IEEE 802.11 y las arquitecturas de gestión centralizada mediante **Controladores Inalámbricos (WLC - Wireless LAN Controllers)**.

## Radiofrecuencia y Bandas de Frecuencia

| Banda | Rango de Frecuencia | Canales sin superposición | Alcance vs Velocidad |
|---|---|---|---|
| **2.4 GHz** | 2.400 – 2.4835 GHz | Solo 3 canales: **1, 6 y 11** (en América) | Mayor alcance, mejor penetración de paredes, pero muy congestionada (Bluetooth, microondas). |
| **5 GHz** | 5.150 – 5.850 GHz | Hasta **24 canales** de 20 MHz | Menor alcance, mayor absorción por obstáculos, pero altísima velocidad y menor interferencia. |
| **6 GHz (Wi-Fi 6E/7)** | 5.925 – 7.125 GHz | Hasta **59 canales** de 20 MHz | Ancho de banda masivo sin interferencia de dispositivos heredados. |

```text
Canales en 2.4 GHz (ancho de 22 MHz espaciados cada 5 MHz):
[ Canal 1 ]     [ Canal 6 ]     [ Canal 11 ]  <--- Únicos 3 canales que no interfieren entre sí
```

## Estándares IEEE 802.11

- **802.11b / 802.11g**: Tecnologías legacy en 2.4 GHz (11 Mbps y 54 Mbps).
- **802.11n (Wi-Fi 4)**: Introduce MIMO (múltiples antenas) y opera en 2.4 y 5 GHz (hasta 600 Mbps).
- **802.11ac (Wi-Fi 5)**: Opera exclusivamente en 5 GHz, agrega canales de 80 y 160 MHz y MU-MIMO en downstream (hasta 6.9 Gbps).
- **802.11ax (Wi-Fi 6 / 6E)**: Introduce **OFDMA** (múltiples usuarios por canal), Target Wake Time (TWT para IoT) y opera en 2.4, 5 y 6 GHz.

## Arquitecturas de Access Points: Autónomos vs Lightweight

### 1. APs Autónomos (*Standalone*)
Cada AP es una entidad independiente que debe configurarse uno por uno (SSID, contraseñas, VLANs, canales de radio). Es inviable en campus corporativos con cientos de APs porque no admite roaming fluido ni gestión unificada de RF.

### 2. APs Ligeros (*Lightweight APs - LAP*) y WLC
Los APs no tienen configuración local. Al encenderse, obtienen una IP por DHCP, descubren al controlador inalámbrico (WLC) y establecen dos túneles cifrados mediante **CAPWAP (RFC 5415)**:
- **Túnel de Control CAPWAP**: Puerto UDP **5246** (cifrado con DTLS).
- **Túnel de Datos CAPWAP**: Puerto UDP **5247** (transporta las tramas de los usuarios hacia el WLC).

```text
[ Cliente Wi-Fi ] ~~~ RF ~~~ [ Lightweight AP ] ======= Túnel CAPWAP ======= [ WLC ] ---> Red Cableada / Core
```

### Arquitectura Split-MAC
- **Funciones en el AP (Real-Time MAC)**: Tramas Beacon, sondeo de tramas (probe request/response), acuses de recibo (ACKs), encriptación/desencriptación de capa física.
- **Funciones en el WLC (Management MAC)**: Autenticación 802.1X, gestión de movilidad y *roaming* sin interrupción, políticas de calidad de servicio (QoS), traducción de tramas 802.11 a 802.3 Ethernet y asignación dinámica de canales y potencia (RRM - Radio Resource Management).

## Modos de Operación de APs Cisco

- **Local Mode (por defecto)**: Todo el tráfico de clientes se encapsula por CAPWAP y se envía al WLC.
- **FlexConnect**: Diseñado para sucursales remotas conectadas por enlaces WAN lentos. Si el enlace WAN al WLC cae, el AP conmuta el tráfico localmente sin desconectar a los usuarios.
- **Monitor / Sniffer**: El AP no atiende clientes; se dedica a capturar paquetes de RF o buscar fuentes de interferencia.
- **Rogue Detector**: Escucha tráfico cableado e inalámbrico para detectar APs no autorizados (*Rogue APs*).

## Seguridad Inalámbrica

- **WPA2-Personal (PSK)**: Clave precompartida única para todos los usuarios.
- **WPA2/WPA3-Enterprise (802.1X / EAP)**: Cada usuario se autentica con su nombre de usuario y contraseña individual o certificado digital validado contra un servidor **RADIUS** (como Cisco ISE).
- **WPA3**: Introduce **SAE (Simultaneous Authentication of Equals)** eliminando vulnerabilidades a ataques de diccionario offline y forzando cifrado de 192 bits en enterprise.

## Proceso de Descubrimiento del WLC y Topologías WLAN (CCNA 2.6 / 2.7 / 2.9)

En arquitecturas centralizadas Cisco, cuando un **Lightweight AP** recibe alimentación PoE e IP por DHCP, sigue una secuencia ordenada para encontrar al **WLC** y descargar su configuración (*Join Process*):

1. **Broadcast L2/L3 CAPWAP** en la propia subred (si el WLC comparte VLAN).
2. **IPs de WLC aprendidas previamente** guardadas en la NVRAM del AP (último primario/secundario).
3. **Opción DHCP 43:** El servidor DHCP entrega la IP del controlador codificada en hexadecimal TLV (`f104.<hex-ip>`).
4. **Resolución DNS:** Consulta el registro `cisco-capwap-controller.<dominio>` (o `cisco-lwapp-controller`).

Una vez descubierto el WLC, el AP autentica su certificado X.509, establece el túnel de control **DTLS UDP/5246**, descarga la imagen/configuración del **WLAN Profile** y mapea cada **SSID** (nombre lógico de red) a una interfaz dinámica / **VLAN** del switch cableado mediante un puerto **Trunk 802.1Q** conectado al WLC.

### Terminología y Conexión Física del WLC al Switch
| Término Wireless | Definición Oficial IEEE 802.11 |
| :--- | :--- |
| **IBSS (Ad-Hoc)** | Comunicación directa punto a punto entre clientes sin Access Point |
| **BSS (Basic Service Set)** | Un único AP dando cobertura a sus clientes asociados, identificado por su **BSSID** (MAC de radio) |
| **ESS (Extended Service Set)** | Múltiples APs compartiendo el **mismo SSID** y superponiendo celdas (~15–20 %) para permitir **roaming** transparente |

```cisco
! Puerto del switch hacia el Controlador WLC (debe ser Trunk con todas las VLANs Wi-Fi)
SW-Core(config)# interface GigabitEthernet0/10
SW-Core(config-if)# description Uplink Trunk hacia WLC Management + Client VLANs
SW-Core(config-if)# switchport trunk encapsulation dot1q
SW-Core(config-if)# switchport mode trunk
SW-Core(config-if)# switchport trunk allowed vlan 10,20,99
! Puerto hacia un Lightweight AP en modo Local (solo requiere Access VLAN de gestión AP)
SW-Acceso(config)# interface GigabitEthernet0/12
SW-Acceso(config-if)# switchport mode access
SW-Acceso(config-if)# switchport access vlan 99
SW-Acceso(config-if)# spanning-tree portfast
```

## Errores comunes

- **Configurar canales superpuestos en 2.4 GHz (ej. canales 2, 3 o 4)**: Provoca colisiones masivas por interferencia de canal adyacente. En 2.4 GHz solo se deben planificar celdas con canales 1, 6 y 11.
- **Creer que el AP Lightweight almacena configuraciones de SSID**: Si un LAP pierde conectividad con el WLC en modo Local, deja de emitir beacons y los usuarios pierden conexión de inmediato.

## Checklist antes de avanzar

- [ ] Conozco las diferencias entre las bandas de 2.4 GHz, 5 GHz y 6 GHz.
- [ ] Entiendo el concepto de Split-MAC y qué tareas realiza el AP vs el WLC.
- [ ] Conozco los puertos UDP de CAPWAP (5246 control y 5247 datos).
- [ ] Sé cómo opera WPA2/WPA3 Enterprise con autenticación 802.1X y servidores RADIUS.
