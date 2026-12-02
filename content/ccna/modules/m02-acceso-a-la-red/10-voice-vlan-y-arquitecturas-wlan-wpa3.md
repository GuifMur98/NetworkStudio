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

En redes de campus empresariales, un único cable UTP alimenta un **teléfono IP PoE** y un **PC conectado detrás** del teléfono, al mismo tiempo que los **Access Points** operan centralizados o distribuidos mediante túneles CAPWAP hacia un WLC. Ambos escenarios son clave en el Dominio 2.0 del CCNA 200-301 v1.1.

## 1. Configuración de Voice VLAN y LLDP-MED en Switch Cisco

Aunque circulan tramas etiquetadas para voz y sin etiqueta para datos, **no** se configura `switchport mode trunk`, sino modo acceso con `switchport voice vlan`:

| Tráfico | Etiqueta 802.1Q | Prioridad CoS | Protocolo de Descubrimiento |
| :--- | :--- | :---: | :--- |
| Voz IP (Teléfono) | Etiquetada (Voice VLAN) | `5` (EF) | CDP / LLDP-MED |
| Datos (PC detrás del teléfono) | Sin etiqueta (Access VLAN) | `0` (Best Effort) | No aplica |

```cisco
SW1(config)# vlan 10
SW1(config-vlan)# name DATOS
SW1(config)# vlan 20
SW1(config-vlan)# name VOZ
SW1(config)# lldp run

SW1(config)# interface GigabitEthernet0/1
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
SW1(config-if)# switchport voice vlan 20
SW1(config-if)# spanning-tree portfast
SW1(config-if)# mls qos trust cos
```

## 2. Modos de Access Points y Túneles CAPWAP

En arquitectura Split-MAC con WLC (UDP **5246** control / UDP **5247** datos):

- **Local Mode (Predeterminado):** todo el tráfico cliente atraviesa el túnel CAPWAP hacia el WLC en el campus central.
- **FlexConnect Mode:** diseñado para sucursales WAN; el WLC gestiona políticas, pero el tráfico local conmuta en el switch local y sobrevive a caídas WAN.
- **Monitor / Sniffer / Rogue Detector:** AP dedicado a análisis RF, captura 802.11 o detección de APs no autorizados.

## 3. Seguridad WLAN: De WPA2 a WPA3 y PMF

- **WPA2-Personal / Enterprise:** AES-CCMP. PSK vulnerable a captura pasiva del 4-Way Handshake.
- **WPA3-Personal:** usa **SAE (Simultaneous Authentication of Equals)** y exige **PMF (802.11w)** evitando ataques de desautenticación falsificada.
- **WPA3-Enterprise:** EAP sobre TLS/RADIUS con suite opcional **CNSA 192-bit** (GCMP-256).

## Errores comunes

- Configurar `switchport mode trunk` en puertos de usuario final en vez de `switchport voice vlan`, abriendo la puerta a VLAN hopping.
- Olvidar `lldp run` al conectar teléfonos de terceros que no hablan CDP.
- Bloquear UDP `5246` o `5247` en ACLs entre APs y el WLC.

## Checklist antes de avanzar

- [ ] Verificar Voice VLAN asignada con `show interfaces Gi0/1 switchport`.
- [ ] Distinguir puertos CAPWAP control (5246) y data (5247).
- [ ] Identificar cuándo usar FlexConnect frente a Local Mode y ventajas de WPA3 SAE + PMF.
