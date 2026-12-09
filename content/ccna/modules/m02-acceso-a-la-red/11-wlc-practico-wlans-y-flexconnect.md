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

En el examen **CCNA 200-301 v1.1** (Dominio 2.0 Network Access), no basta con memorizar bandas de frecuencia: debes entender la integración física y lógica completa entre el **switch de acceso/distribución**, las **interfaces dinámicas del Cisco WLC**, el proceso de descubrimiento **CAPWAP** de un Access Point y la configuración paso a paso de una **WLAN corporativa con WPA2/WPA3 y FlexConnect**. Este diseño de extremo a extremo es el que sostiene cualquier red Wi-Fi empresarial de campus o sucursales.

## Arquitectura de Switch + vWLC y mapeo de VLANs

Un Wireless LAN Controller (como vWLC o Catalyst 9800) concentra múltiples redes inalámbricas sobre un único **puerto de distribución troncal 802.1Q** conectado al switch. En ese enlace circulan tanto la VLAN de administración del propio controlador y de los APs (por ejemplo `VLAN 99`) como las VLANs de tráfico de clientes (`VLAN 10` Corporativa, `VLAN 20` Invitados), cada una asociada en el WLC a una **interfaz dinámica** con su propia puerta de enlace.

El diseño del puerto del switch hacia cada AP depende directamente del modo operativo del controlador:

| Elemento de red | Modo del puerto en Switch | VLANs configuradas | Comportamiento del tráfico de clientes |
| :--- | :--- | :--- | :--- |
| **WLC Distribution Port** | `switchport mode trunk` | Native 99 + Allowed 10,20,99 | Termina túneles CAPWAP y mapea cada SSID a su interfaz dinámica |
| **AP en Local Mode** | `switchport mode access` | Access `VLAN 99` (AP Mgmt) | Encapsula tramas 802.11 en CAPWAP (`UDP 5247`) hasta el WLC |
| **AP en FlexConnect** | `switchport mode trunk` | Native 99 + Allowed 10,20,99 | Desencapsula tráfico cliente localmente hacia las VLANs del switch remoto |

## Flujo de descubrimiento CAPWAP entre subredes

Cuando un Lightweight AP arranca sin configuración estática en su memoria NVRAM, sigue una secuencia determinista para localizar al WLC y unirse mediante CAPWAP:

1. **DHCP y Opción 43**: El AP solicita una dirección IP por DHCP; si reside en una subred L3 distinta a la del WLC, el servidor DHCP entrega la **Opción 43** codificada en formato TLV (`f104` + la IP hexadecimal del WLC Management) para indicarle dónde registrarse.
2. **Resolución DNS**: Si no recibe Opción 43, consulta al servidor DNS el nombre **`CISCO-CAPWAP-CONTROLLER.dominio-local`**.
3. **Broadcast L2**: Si falla DNS, envía una petición CAPWAP Discovery en broadcast dentro de su propia subred por si el WLC comparte VLAN.
4. **Lista de controladores en NVRAM**: Consulta los WLC primario, secundario y terciario almacenados de registros anteriores.
5. **Túneles DTLS y Data**: Negocia certificados y establece el canal de control cifrado en **UDP 5246**, descarga imagen y perfil RF del grupo, y levanta **UDP 5247** para datos.

## Configuración de Switch + AireOS WLC y seguridad WPA2/WPA3

```text
! 1. Preparación del Switch conectado al puerto Distribution del vWLC
SW1(config)# vlan 10
SW1(config-vlan)# name CORP-WLAN
SW1(config)# vlan 20
SW1(config-vlan)# name GUEST-WLAN
SW1(config)# vlan 99
SW1(config-vlan)# name WLC-MGMT
SW1(config-vlan)# exit

SW1(config)# interface GigabitEthernet0/1
SW1(config-if)# description Trunk hacia WLC Distribution Port
SW1(config-if)# switchport trunk encapsulation dot1q
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport trunk native vlan 99
SW1(config-if)# switchport trunk allowed vlan 10,20,99
SW1(config-if)# no shutdown

! 2. Creación de interfaz dinámica y WLAN WPA2/WPA3 en Cisco AireOS WLC CLI
(Cisco Controller) > config interface create corp-vlan10 10
(Cisco Controller) > config interface address dynamic-interface corp-vlan10 10.10.10.2 255.255.255.0 10.10.10.1
(Cisco Controller) > config interface vlan corp-vlan10 10
(Cisco Controller) > config interface port corp-vlan10 1

(Cisco Controller) > config wlan create 1 CORP-WIFI CORP-WIFI
(Cisco Controller) > config wlan interface 1 corp-vlan10
(Cisco Controller) > config wlan security wpa wpa2 ciphers aes enable 1
(Cisco Controller) > config wlan security wpa akm psk set-key ascii CiscoWiFi2026! 1
(Cisco Controller) > config wlan pmf optional 1
(Cisco Controller) > config wlan enable 1
```

En la configuración de seguridad inalámbrica sobre esta WLAN, **WPA2-PSK** resulta vulnerable a captura pasiva y ataques de diccionario offline, mientras que **WPA3-Personal (SAE)** introduce intercambio *Dragonfly* con *Forward Secrecy* y exige **PMF (802.11w)** obligatorio. En redes corporativas con directorio de usuarios se selecciona **AKM 802.1X** apuntando a RADIUS/ISE, o **WPA3-Enterprise 192-bit** con cifrado **GCMP-256**.

Para verificar el registro del AP, los interfaces y los clientes asociados en consola del controlador:

```text
(Cisco Controller) > show interface summary
(Cisco Controller) > show wlan summary
(Cisco Controller) > show ap summary
(Cisco Controller) > show client summary
```

## Errores comunes

- **Crear la WLAN pero asignarla a la interfaz `management` por defecto**: Los clientes se asocian al SSID, pero nunca reciben IP de su VLAN corporativa o mezclan tráfico de usuario con la red de gestión.
- **Olvidar incluir la VLAN de usuarios en `switchport trunk allowed vlan` hacia el WLC**: Aunque la interfaz dinámica esté creada en el WLC, el switch descarta las tramas etiquetadas al cruzar el puerto troncal.
- **No codificar correctamente la Opción 43 DHCP cuando el AP está en otra subred**: El AP obtiene IP pero nunca encuentra al controlador porque el broadcast CAPWAP Discovery no atraviesa routers.
- **Habilitar FlexConnect Local Switching dejando el puerto del AP en modo `access`**: En local switching, el AP etiqueta cada SSID hacia el switch remoto; sin puerto `trunk` en el switch de sucursal, los clientes pierden salida.

## Checklist antes de avanzar

- [ ] Diseño correctamente puertos `trunk` hacia el WLC y diferencio puertos `access` (AP Local) frente a `trunk` (AP FlexConnect).
- [ ] Ordeno el proceso de descubrimiento CAPWAP: DHCP Opción 43, DNS, broadcast L2 y caché NVRAM.
- [ ] Creo interfaces dinámicas mapeadas a VLANs y las vinculo a su WLAN correspondiente en el WLC.
- [ ] Verifico estado de APs, interfaces y clientes con `show ap summary`, `show wlan summary` y `show client summary`.
- [ ] Distingo requisitos criptográficos de WPA2-PSK, WPA3-SAE (PMF) y WPA3-Enterprise (GCMP-256).
