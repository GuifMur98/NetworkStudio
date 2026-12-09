---
title: "CCNA 06 · Arquitecturas Wireless Cisco: APs Lightweight, CAPWAP, FlexConnect y WPA3"
order: 29
category: "Cisco CCNA"
description: "Manual técnico completo de redes inalámbricas empresariales Cisco para CCNA 200-301 v1.1: física RF 2.4/5/6 GHz, arquitecturas autónomas vs Split-MAC con WLC, túneles CAPWAP, FlexConnect, perfiles WLAN y seguridad WPA2/WPA3 Enterprise."
readTimeMinutes: 45
---

# Manual Técnico: Redes Inalámbricas Empresariales Cisco — WLC, CAPWAP y WPA3 (CCNA 200-301 v1.1)

## 1. Propósito Operativo de las Redes WLAN Basadas en Controlador

En un entorno empresarial con decenas o cientos de puntos de acceso (**APs**), administrar cada radio de forma individual (*Autonomous AP*) es inviable: el roaming entre oficinas se vuelve lento, los canales interfieren entre sí y un cambio de clave o política de seguridad exige modificar manualmente cada equipo en techo. Para resolverlo, las redes Wi-Fi corporativas separan el plano de control y gestión hacia un **WLC (*Wireless LAN Controller*)** físico, virtual (`vWLC` / `Catalyst 9800-CL`) o en la nube (**Cisco Meraki**), mientras los puntos de acceso operan en modo **Lightweight (LAP)**.

Este manual desarrolla los fundamentos de radiofrecuencia (RF), la mecánica interna del protocolo **CAPWAP** (túneles UDP de control y datos), el contraste operativo entre **Local Mode** y **FlexConnect**, la integración L2/L3 entre el WLC y el switch de acceso, y el endurecimiento de seguridad con **WPA2/WPA3-Enterprise (802.1X/RADIUS)** conforme a los dominios **1.11, 2.6, 2.7, 2.8 y 2.9** de **CCNA 200-301 v1.1**.

---

## 2. Arquitectura Wireless Cisco: Split-MAC, CAPWAP y Modos de Operación

En una arquitectura unificada Cisco, el procesamiento de la trama IEEE 802.11 se divide entre el **AP Lightweight** y el **WLC** mediante el paradigma **Split-MAC**: las funciones críticas en tiempo real (beacons, respuestas Probe, ACKs 802.11, cifrado/descifrado RF) se ejecutan en el AP, mientras las funciones de decisión y red (autenticación 802.1X/RADIUS, asociación de clientes, roaming entre APs, QoS y traducción 802.11 ↔ Ethernet 802.3) residen en el WLC.

![Arquitectura Wireless Cisco: APs Lightweight, CAPWAP, FlexConnect y WPA3](/illustrations/manuals/ccna-06-wireless-wlc-arquitecturas-wpa3.svg)

### Componentes Clave y Flujo de Comunicación

1. **WLC (*Wireless LAN Controller*):** Centraliza las políticas **WLAN** (SSIDs, seguridad, mapeo a VLANs dinámicas), gestiona la potencia y canales RF mediante **RRM (*Radio Resource Management*)**, y termina los túneles CAPWAP en su interfaz de gestión (*Management Interface*).
2. **Switch de Campus (Trunk 802.1Q hacia WLC / Access hacia APs):** El puerto conectado al WLC suele configurarse como **Trunk 802.1Q** para transportar simultáneamente la VLAN de gestión del controlador y las distintas VLANs de usuario (Corporativa, Invitados, IoT). Los puertos conectados a los APs Lightweight en modo *Local* normalmente son puertos **Access PoE+ (`802.3at` / `802.3bt`)** en la VLAN de APs, ya que todo el tráfico del cliente viaja encapsulado dentro de CAPWAP hasta el WLC.
3. **Túneles CAPWAP (*Control and Provisioning of Wireless Access Points*, RFC 5415):**
   - **CAPWAP Control (`UDP 5246`):** Cifrado obligatoriamente mediante **DTLS** (*Datagram TLS*). Transporta descubrimiento, descarga de firmware, métricas RF y autenticación de clientes.
   - **CAPWAP Data (`UDP 5247`):** Encapsula las tramas de datos 802.11 de los clientes inalámbricos desde el AP hasta el WLC (cifrado DTLS opcional).

---

## 3. Deep-Dive Técnico: Radiofrecuencia, Descubrimiento CAPWAP y FlexConnect

### 3.1 Bandas RF (2.4 GHz, 5 GHz, 6 GHz) y Planificación de Canales

| Banda RF | Estándares Wi-Fi | Canales No Solapados | Ancho de Canal Típico | Características Operativas en Producción |
| :--- | :--- | :--- | :--- | :--- |
| **2.4 GHz** | `802.11b/g/n/ax` | **Solo 3 canales** (`1, 6, 11` en 20 MHz) | `20 MHz` | Mayor alcance y penetración en muros, pero **muy congestionada** (Bluetooth, microondas, cocanal) |
| **5 GHz** | `802.11a/n/ac/ax` | Hasta **21–25 canales** (incl. DFS) | `20` o `40 MHz` en oficinas | Menor alcance por mayor atenuación, altísima capacidad y menor interferencia |
| **6 GHz** | `802.11ax` (**Wi-Fi 6E**) / `802.11be` (**Wi-Fi 7**) | Hasta **59 canales** de 20 MHz | `40 / 80 / 160 MHz` | Espectro limpio exclusivo para clientes modernos; **exige WPA3 obligatorio** y PMF |

En redes de alta densidad (aulas, auditorios, oficinas abiertas), nunca utilices canales de 80 MHz en 5 GHz si necesitas reutilización de celdas, ni canales intermedios (`2, 3, 4, 5`) en 2.4 GHz que causan **interferencia de canal adyacente (ACI)** más destructiva que la cocanal.

### 3.2 Secuencia de Descubrimiento y Unión (*Join*) del AP al WLC

Cuando un AP Lightweight recibe alimentación PoE+ y obtiene su IP por DHCP, ejecuta esta secuencia determinista para localizar al WLC:

1. **Broadcast en Subred Local:** Envía un *CAPWAP Discovery Request* a `255.255.255.255` (útil solo si AP y WLC comparten la misma VLAN/subred).
2. **Opción DHCP 43 (*Vendor-Specific Information*):** El servidor DHCP entrega la IP del WLC codificada en hexadecimal TLV (`f1:04:<IP_hex>` en Cisco IOS). Es el método estándar en despliegues multisubred.
3. **Resolución DNS (`CISCO-CAPWAP-CONTROLLER.dominio`):** Si el AP conoce su sufijo DNS, consulta el registro `A` del nombre reservado `CISCO-CAPWAP-CONTROLLER`.
4. **Lista de Controladores Previamente Almacenados (NVRAM):** Si el AP ya estuvo unido antes, intenta contactar directamente al WLC primario, secundario o terciario memorizados.
5. **Validación DTLS y Descarga de Imagen/Configuración:** Una vez elegido el WLC con menor carga o prioridad configurada, establecen el túnel **DTLS (UDP 5246)** usando certificados X.509 de fábrica (**MIC/SUDI**), el AP descarga su firmware si difiere del WLC y entra en estado **`Registered`** para comenzar a radiar SSIDs.

### 3.3 Comparativa de Arquitecturas Wireless y Modos de AP

| Arquitectura / Modo | Plano de Control | Plano de Datos (Tráfico Cliente) | Puerto de Switch hacia el AP | Caso de Uso Ideal |
| :--- | :--- | :--- | :--- | :--- |
| **WLC Centralizado (`Local Mode`)** | Centralizado en WLC (`UDP 5246`) | **Centralizado en WLC** vía túnel `UDP 5247` | **Access** (1 VLAN de APs) | Campus corporativo con WLC local y enlaces LAN rápidos |
| **FlexConnect (`Local Switching`)** | Centralizado en WLC remoto (WAN) | **Conmutado localmente** en la VLAN del switch de la sucursal | **Trunk 802.1Q** (VLAN AP + VLANs clientes) | **Sucursales remotas** sobre WAN/MPLS; sigue operando si cae la WAN (*Standalone*) |
| **Cloud Managed (Meraki)** | Plano de control en la **Nube HTTPS** | Conmutado **localmente** en la LAN de la sede | **Trunk 802.1Q** o Access según SSID | Sedes distribuidas con gestión *zero-touch* sin hardware WLC on-premise |
| **Autónomo (*Autonomous*)** | Local en cada AP | Local en cada AP | Trunk 802.1Q (1 subinterfaz por SSID) | Laboratorios o micro-oficinas (1–2 APs); obsoleto a escala empresarial |

---

## 4. Seguridad Inalámbrica: De WPA2 a WPA3-Personal y WPA3-Enterprise

Las redes empresariales han abandonado WEP, TKIP y WPA1 por vulnerabilidades criptográficas triviales. El estándar **CCNA 200-301 v1.1** exige dominar la transición entre **WPA2** y **WPA3**:

- **WPA2-Personal (PSK) vs WPA3-Personal (SAE):** WPA2-PSK deriva la clave mediante un *4-way handshake* vulnerable a ataques de diccionario offline tras capturar los paquetes EAPOL. **WPA3-Personal** sustituye PSK por **SAE (*Simultaneous Authentication of Equals* / Dragonfly)**, que garantiza **Forward Secrecy** e impide ataques offline de fuerza bruta aunque un atacante grabe toda la negociación por aire.
- **PMF (*Protected Management Frames*, 802.11w):** En WPA2 estándar las tramas de gestión (*Deauthentication / Disassociation*) viajaban en texto plano, permitiendo ataques DoS triviales de desautenticación. **WPA3 hace obligatorio el cifrado/integridad de tramas de gestión (PMF)**.
- **WPA2/WPA3-Enterprise (802.1X / EAP + RADIUS):** En lugar de una contraseña compartida única, cada usuario o equipo presenta credenciales individuales o certificados digitales (**EAP-TLS**, **PEAP-MSCHAPv2**) que el WLC (actuando como **Authenticator**) reenvía vía **RADIUS (`UDP 1812/1813`)** hacia un servidor **Cisco ISE** o FreeRADIUS (*Authentication Server*). Una vez validado, RADIUS puede retornar atributos dinámicos como **VLAN Override** para ubicar al usuario en su segmento exacto.

---

## 5. Implementación Completa y Verificación en Producción

### Bloque 1: Infraestructura Switch Catalyst L2 + DHCP Opción 43 hacia WLC y APs

```cisco
enable
configure terminal
hostname CORE-SW1
!
vlan 10
 name WLAN-CORP
vlan 20
 name WLAN-GUEST
vlan 99
 name WLC-AP-MGMT
exit
!
! Habilitar enrutamiento y pools DHCP con Opción 43 para que los APs descubran el WLC 10.99.0.10
ip routing
ip dhcp excluded-address 10.99.0.1 10.99.0.20
ip dhcp pool POOL_AP_MGMT
 network 10.99.0.0 255.255.255.0
 default-router 10.99.0.1
 dns-server 10.10.0.53
 ! f1 (sub-opcion Cisco CAPWAP) + 04 (4 bytes = 1 IP) + 0a63.000a (10.99.0.10 en hex)
 option 43 hex f104.0a63.000a
exit
!
ip dhcp excluded-address 10.10.10.1 10.10.10.10
ip dhcp pool POOL_WLAN_CORP
 network 10.10.10.0 255.255.255.0
 default-router 10.10.10.1
 dns-server 10.10.0.53
exit
!
interface Vlan99
 ip address 10.99.0.1 255.255.255.0
 no shutdown
interface Vlan10
 ip address 10.10.10.1 255.255.255.0
 no shutdown
exit
!
! Puerto Trunk 802.1Q hacia el WLC (permite gestión 99 y VLANs dinámicas 10, 20)
interface GigabitEthernet0/1
 description Enlace Trunk hacia WLC1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,99
 switchport nonegotiate
 no shutdown
exit
!
! Puerto hacia AP Lightweight en Local Mode (Access VLAN 99 + PortFast + PoE+)
interface GigabitEthernet0/2
 description Acceso PoE+ hacia AP1-OFICINA (Local Mode)
 switchport mode access
 switchport access vlan 99
 spanning-tree portfast
 spanning-tree bpduguard enable
 power inline auto
 no shutdown
exit
end
copy running-config startup-config
```

### Bloque 2: Configuración de WLC Cisco (Catalyst 9800 IOS-XE / AireOS equivalente) con WPA3-Enterprise

```cisco
! Configuración estilo Cisco Catalyst 9800 (IOS-XE Wireless Controller)
configure terminal
!
! 1. Definir servidor RADIUS (Cisco ISE)
radius server ISE-01
 address ipv4 10.99.0.50 auth-port 1812 acct-port 1813
 key CiscoRadius#2026
exit
aaa new-model
aaa group server radius RADIUS-GRP
 server name ISE-01
aaa authentication dot1x DOT1X-WLAN group RADIUS-GRP
!
! 2. Crear perfil WLAN Corporativo con WPA3-Enterprise (802.1X) y PMF obligatorio
wlan CORP-WIFI 10 CORP-WIFI
 security wpa wpa3
 security wpa akm dot1x
 security pmf mandatory
 security dot1x authentication-list DOT1X-WLAN
 no shutdown
exit
!
! 3. Policy Profile: asignar VLAN 10 y switching centralizado (Local Mode)
wireless profile policy POLICY-CORP
 central switching
 central authentication
 vlan 10
 no shutdown
exit
!
! 4. Policy Tag que vincula el SSID (WLAN Profile) con el Policy Profile
wireless tag policy TAG-CAMPUS
 wlan CORP-WIFI policy POLICY-CORP
exit
```

### Bloque 3: Comandos de Verificación Operativa en Switch y WLC

```text
WLC-C9800# show ap summary
Number of APs: 2
AP Name            Slots  AP Model         Ethernet MAC    Location          Country  IP Address    State
------------------+------+----------------+---------------+-----------------+--------+-------------+-----------
AP1-OFICINA-P1     2      C9120AXI-B       00a3.8e11.2200  Piso 1            US       10.99.0.21    Registered
AP2-OFICINA-P2     2      C9120AXI-B       00a3.8e11.3340  Piso 2            US       10.99.0.22    Registered

WLC-C9800# show wlan summary
Number of WLANs: 1
WLAN ID  Profile Name  SSID       Status  Security
-------+-------------+----------+-------+-----------------------------------------
10       CORP-WIFI     CORP-WIFI  UP      [WPA3][802.1x][AES][PMF Mandatory]

WLC-C9800# show wireless client summary
Number of Clients: 2
MAC Address    AP Name          Type ID   State             Protocol       Method
--------------+----------------+---------+-----------------+--------------+---------
a483.e721.9c40 AP1-OFICINA-P1   10        Run               11ax(5 GHz)    Dot1x

CORE-SW1# show power inline GigabitEthernet0/2
Interface Admin  Oper       Power   Device              Class Max
                            (Watts)
--------- ------ ---------- ------- ------------------- ----- ----
Gi0/2     auto   on         15.4    AIR-AP9120AXI-B     4     30.0
```

---

## 6. Caso Clínico Resuelto: APs en Sucursal Incapaces de Unirse al WLC tras Cambio de Router

**Síntoma reportado:** Los APs recién instalados en la sucursal B (`10.20.99.0/24`) encienden sus LEDs PoE+ y obtienen dirección IP del router local, pero nunca aparecen en `show ap summary` del WLC central (`10.99.0.10`).

**Diagnóstico metódico paso a paso:**
1. En el switch de acceso de la sucursal, `show cdp neighbors detail` confirma que el AP obtuvo la IP `10.20.99.25/24`, pero su consola reporta `%CAPWAP-3-ERRORLOG: Could not discover any MWAR`.
2. Como el AP y el WLC están en subredes diferentes (`10.20.99.0/24` vs `10.99.0.0/24`), el broadcast inicial `255.255.255.255` del AP **no atraviesa el router**.
3. Al inspeccionar `show running-config` del servidor DHCP en la sucursal, se verifica que falta la **Opción 43** (o un registro DNS `CISCO-CAPWAP-CONTROLLER`) y una ACL en el enlace WAN estaba bloqueando los puertos **UDP `5246`** y **UDP `5247`**.
4. **Resolución quirúrgica:**
   - Añadir `option 43 hex f104.0a63.000a` (que traduce `10.99.0.10`) al pool DHCP `10.20.99.0/24` o crear la entrada DNS correspondiente.
   - Permitir explícitamente `permit udp 10.20.99.0 0.0.0.255 host 10.99.0.10 eq 5246 5247` en las ACLs WAN.
   - Cambiar los APs de la sucursal a modo **FlexConnect (`local switching`)** y configurar el puerto del switch hacia cada AP en modo **Trunk 802.1Q** para que el tráfico de datos de los usuarios locales no consuma ancho de banda WAN innecesario hacia el WLC central.

---

## 7. Errores comunes y troubleshooting en producción

- **Desajuste de zona horaria o certificado expirado en el AP:** El túnel DTLS (`UDP 5246`) falla silenciosamente si la fecha/hora del WLC difiere drásticamente de la validez del certificado del AP. Configura siempre **NTP** sincronizado en el WLC.
- **Usar puerto `Access` hacia un AP configurado en modo FlexConnect Local Switching:** Si el AP intenta etiquetar tramas 802.1Q para una VLAN corporativa local (`VLAN 10`) por un puerto `access` de la VLAN `99`, el switch descartará todo el tráfico de los clientes inalámbricos. Los APs FlexConnect con conmutación local requieren puerto **Trunk 802.1Q**.
- **Mezclar canales `2, 3, 4, 8, 9` en 2.4 GHz:** Genera interferencia de canal adyacente severa que degrada el rendimiento peor que compartir el mismo canal. Usa estrictamente el plan `1, 6, 11`.
- **Habilitar WPA3 obligatorio en un SSID que aún atiende dispositivos IoT o escáneres antiguos:** Los clientes heredados sin soporte SAE/PMF fallarán al asociarse. Usa modo de transición (`WPA2+WPA3`) en redes heredadas o crea un SSID separado exclusivo para IoT en WPA2-AES.
- **Omitir puertos UDP `5246` y `5247` en firewalls intermedios:** Muchos administradores abren TCP `443` pensando en la GUI del WLC pero bloquean UDP `5246/5247`, impidiendo cualquier registro CAPWAP de los APs.

---

## 8. Checklist de dominio y verificación rápida

- [ ] Diferencio la arquitectura autónoma frente a la arquitectura unificada **Split-MAC** con WLC y **CAPWAP** (`UDP 5246` control DTLS / `UDP 5247` datos).
- [ ] Planifico canales no solapados en **2.4 GHz (`1, 6, 11`)**, **5 GHz** y **6 GHz (Wi-Fi 6E)**.
- [ ] Domino los mecanismos de descubrimiento CAPWAP: Broadcast L2, **Opción DHCP 43**, DNS `CISCO-CAPWAP-CONTROLLER` y lista NVRAM.
- [ ] Distingo exactamente cuándo configurar puertos de switch hacia APs como **Access** (*Local Mode*) frente a **Trunk 802.1Q** (*FlexConnect Local Switching*).
- [ ] Configuro y audito perfiles WLAN con **WPA3-SAE**, **WPA3-Enterprise (802.1X/RADIUS)** y **PMF (802.11w)**.
- [ ] Verifico estado operativo de APs, clientes y alimentación PoE+ mediante `show ap summary`, `show wlan summary`, `show wireless client summary` y `show power inline`.
