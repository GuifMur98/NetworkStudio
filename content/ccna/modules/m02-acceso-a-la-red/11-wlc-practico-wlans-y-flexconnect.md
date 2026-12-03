---
title: "Despliegue Práctico de WLC: Interfaces, VLANs, WLANs WPA3 y FlexConnect"
order: 11
duration: 45
objectives:
  - "Configurar interfaces dinámicas mapeadas a VLANs en un Cisco Wireless LAN Controller (vWLC)."
  - "Crear una WLAN corporativa segura con WPA2/WPA3 AES-CCMP, autenticación PSK o 802.1X y asignar Radio Policy."
  - "Integrar puertos trunk 802.1Q hacia el switch de acceso y puertos trunk FlexConnect para tráfico local en sucursales."
examTopics: ["2.6", "2.7", "2.8", "2.9"]
lab: "lab-45-wlc-wlan-basico"
quiz:
  - q: "¿Qué dirección IP debe figurar en la opción 43 DHCP cuando un Access Point ligero busca un WLC en una subred L3 distinta?"
    options:
      - "La IP Management del WLC codificada en formato TLV (f104 + hexadecimal)"
      - "La máscara de subred del cliente wireless"
      - "La dirección multicast 224.0.0.5 de OSPF"
      - "El nombre NetBIOS del switch L2"
    answer: 0
    explain: "La opción DHCP 43 con sub-opción TLV 0xf1 entrega la IP de gestión del WLC para formar el túnel CAPWAP entre subredes."
  - q: "¿En qué puertos UDP establece un Lightweight AP el túnel CAPWAP Control y CAPWAP Data hacia el WLC?"
    options:
      - "UDP 5246 (Control) y UDP 5247 (Data)"
      - "TCP 22 y TCP 443"
      - "UDP 67 y UDP 68"
      - "TCP 179 y UDP 500"
    answer: 0
    explain: "CAPWAP utiliza UDP 5246 para señalización/control DTLS cifrado y UDP 5247 para encapsular tramas 802.11 de datos."
  - q: "¿Qué modo de puerto debe configurarse en el switch conectado al puerto Distribution de un WLC con múltiples interfaces VLAN dinámicas?"
    options:
      - "Modo trunk 802.1Q permitiendo las VLANs de gestión y de cada WLAN de usuarios"
      - "Modo acceso únicamente en VLAN 1"
      - "PortFast con BPDU Guard activo"
      - "Enlace half-duplex sin encapsulación"
    answer: 0
    explain: "Un WLC transporta múltiples VLANs mediante interfaces dinámicas sobre un único enlace trunk 802.1Q hacia el switch."
  - q: "¿Qué diferencia fundamental existe entre CAPWAP Local Mode y FlexConnect Local Switching?"
    options:
      - "Local Mode centraliza todo el tráfico cliente hasta el WLC; FlexConnect lo conmuta localmente en el switch de la sucursal"
      - "FlexConnect deshabilita el cifrado WPA2/WPA3"
      - "Local Mode no soporta 5 GHz"
      - "FlexConnect solo opera por cable Ethernet"
    answer: 0
    explain: "Local Mode tuneliza 100% del tráfico al controlador; FlexConnect permite local switching para ahorrar ancho de banda WAN y mantener conectividad si cae la WAN."
---
## Para qué sirve este tema

En el examen **CCNA 200-301 v1.1** (Dominio 2.0 Network Access), no basta con conocer la teoría de bandas 2.4/5/6 GHz: se evalúa el flujo real entre el **Switch L2**, la **interfaz Management/Dynamic del WLC**, el descubrimiento **CAPWAP** del Access Point y la creación paso a paso de una **WLAN WPA2/WPA3**. Comprender este enlace L2/L3 entre el puerto de distribución del controlador y la red cableada es indispensable tanto para el examen como para despliegues reales en oficina y campus.

## 1. Arquitectura de Switch + vWLC en Red de Campus

Un controlador WLC se conecta mediante un **troncal 802.1Q** al switch de distribución o acceso, etiquetando la VLAN de gestión (`VLAN 99`) y cada VLAN asignada a una WLAN (`VLAN 10 Empleados`, `VLAN 20 Invitados`). Por su parte, cada Lightweight AP puede conectarse en modo **Local** (puerto acceso en VLAN de APs, todo tráfico viaja por CAPWAP al WLC) o **FlexConnect** (puerto trunk hacia el AP para conmutación local directa en sedes remotas).

| Componente | Puerto Switch Recomendado | VLAN(s) | Función Principal |
| :--- | :--- | :--- | :--- |
| **WLC Distribution Port** | `switchport mode trunk` | Native 99 + Allowed 10,20,99 | Terminación de túneles CAPWAP e interfaces dinámicas por SSID |
| **AP (Local Mode)** | `switchport mode access` | VLAN 99 (AP Mgmt) | Encapsula clientes 802.11 por UDP 5247 hasta el WLC central |
| **AP (FlexConnect)** | `switchport mode trunk` | Native 99 + Allowed 10,20,99 | Desencapsula clientes localmente hacia las VLANs del switch remoto |

## 2. Flujo de Descubrimiento CAPWAP del Access Point

Cuando un AP ligero arranca sin configuración estática previa, sigue este orden estricto para localizar el WLC:
1. Envía DHCP Discover y recibe IP local junto con la **Opción 43** (IP Management del WLC) o resuelve el nombre DNS **`CISCO-CAPWAP-CONTROLLER.<dominio>`**.
2. Intenta broadcast L2 en la misma subred si no obtuvo IP por Opción 43/DNS.
3. Contacta al controlador primario/secundario configurado previamente en su memoria NVRAM.
4. Establece sesión DTLS en **UDP 5246 (Control)**, descarga firmware/configuración del grupo y levanta **UDP 5247 (Data)**.

## 3. Flujo de Configuración en WLC (Switch + AireOS CLI)

```cisco
! En el Switch Cisco conectado al vWLC
SW1(config)# vlan 10
SW1(config-vlan)# name CORP-WLAN
SW1(config-vlan)# vlan 99
SW1(config-vlan)# name WLC-MGMT
SW1(config)# interface GigabitEthernet0/1
SW1(config-if)# switchport trunk encapsulation dot1q
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport trunk allowed vlan 10,20,99
SW1(config-if)# switchport trunk native vlan 99

! Equivalente CLI en Cisco AireOS WLC
(Cisco Controller) > config interface create corp-vlan10 10
(Cisco Controller) > config interface address dynamic-interface corp-vlan10 10.10.10.2 255.255.255.0 10.10.10.1
(Cisco Controller) > config wlan create 1 CORP-WIFI CORP-WIFI
(Cisco Controller) > config wlan interface 1 corp-vlan10
(Cisco Controller) > config wlan security wpa wpa2 ciphers aes enable 1
(Cisco Controller) > config wlan security wpa akm psk set-key ascii CiscoWiFi2026! 1
(Cisco Controller) > config wlan enable 1
```

## 4. Seguridad Wireless WPA2 vs WPA3 en CCNA v1.1

- **WPA2-Personal / Enterprise:** Usa AES-CCMP. Vulnerable a ataques de diccionario offline sobre el 4-way handshake si la PSK es débil.
- **WPA3-Personal (SAE - Simultaneous Authentication of Equals):** Intercambio *Dragonfly* resistente a cracking offline con Forward Secrecy y **Protected Management Frames (PMF)** obligatorio (`802.11w`), bloqueando ataques de desautenticación masiva.
- **WPA3-Enterprise (192-bit opcional):** Cifrado **GCMP-256**, HMAC-SHA-384 y 802.1X/EAP-TLS contra RADIUS/ISE.

## 5. Comprobación Rápida y Troubleshooting Wireless

- `show wlan summary` y `show interface summary` verifican que la WLAN esté `Enabled` y mapeada a la interfaz dinámica correcta.
- `show ap summary` confirma registro CAPWAP (`Registered`), IP y modo (`Local` o `FlexConnect`).
- Error clásico en examen: la WLAN aparece creada pero los clientes inalámbricos nunca obtienen dirección IP DHCP porque olvidaron asignar el **Interface Group / Dynamic Interface** correcto a la WLAN o no incluyeron esa VLAN dentro de `switchport trunk allowed vlan` en el switch de enlace hacia el controlador.
