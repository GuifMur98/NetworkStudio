---
title: "Vigilancia y Defensa Capa 2: CDP/LLDP, STP Manipulation y DTP VLAN Hopping"
order: 5
duration: 45
objectives:
  - "Identificar fugas de información L2 provocadas por CDP/LLDP en puertos de acceso hacia usuarios."
  - "Comprender el secuestro de Root Bridge STP (BPDUs prioridad 0) y negociación DTP maliciosa (`Switch Spoofing`)."
  - "Endurecer switches Cisco con `no cdp enable`, `bpduguard`, `rootguard` y `switchport nonegotiate`."
examTopics: ["KALI-2.2", "STP-BPDU-Guard", "DTP-Hardening"]
lab: "kali-05-cdp-stp-dtp-vs-bpdu-guard"
quiz:
  - q: "¿Qué información crítica filtra una trama CDP sin cifrado que escucha un atacante conectado a un puerto de usuario?"
    options:
      - "Hostname del switch, versión exacta de IOS (útil para buscar CVEs), plataforma hardware, IP de gestión y VLAN nativa"
      - "La contraseña secreta `enable secret` descifrada"
      - "Las sesiones SSL-VPN de FortiGate"
      - "La clave privada de OpenSSL"
    answer: 0
    explain: "CDP/LLDP transmiten inventario detallado cada 60 segundos; debe deshabilitarse en todo puerto hacia PCs o exteriores."
  - q: "¿Qué combinación en Cisco IOS evita que un usuario convierta su puerto de acceso en un enlace Trunk 802.1Q enviando tramas DTP?"
    options:
      - "Configurar estáticamente `switchport mode access` acompañado de `switchport nonegotiate`"
      - "`switchport mode dynamic auto`"
      - "`no spanning-tree`"
      - "`vlan dot1q tag native` solamente"
    answer: 0
    explain: "Por defecto los puertos antiguos/deseables negocian trunks con DTP; `nonegotiate` y `mode access` cierran el vector por completo."
  - q: "¿Qué defensa Spanning Tree detiene inmediatamente un ataque que inyecta BPDUs con prioridad `0` desde una laptop?"
    options:
      - "Habilitar `spanning-tree bpduguard enable` en los puertos de acceso PortFast"
      - "Subir la prioridad del atacante"
      - "Desactivar todas las VLANs"
      - "Habilitar DHCP Snooping solamente"
    answer: 0
    explain: "Cualquier BPDU recibida en un puerto con BPDU Guard coloca el puerto instantáneamente en `err-disabled`."
  - q: "¿Para qué sirve `spanning-tree guard root` respecto a `bpduguard`?"
    options:
      - "Root Guard se aplica en puertos entre switches (ej. distribución -> acceso) para impedir que otro switch anuncie BPDUs superiores y robe el rol de Root Bridge"
      - "Root Guard apaga los ventiladores"
      - "BPDU Guard solo funciona en puertos trunk"
      - "No hay diferencia entre ambas características"
    answer: 0
    explain: "BPDU Guard protege puertos finales donde nunca debe haber switches; Root Guard protege fronteras entre switches."
---
## Para qué sirve este tema

Cuando un auditor o atacante se conecta físicamente a una toma Ethernet de oficina sin autenticación 802.1X, ni siquiera necesita enviar un solo paquete para obtener inteligencia valiosa sobre la infraestructura Cisco. Si los puertos de acceso mantienen configuraciones predeterminadas —protocolos de descubrimiento activos (**CDP/LLDP**), negociación automática de enlaces troncales (**DTP**) y **Spanning Tree** sin protección de borde—, el atacante puede mapear versiones vulnerables de IOS, convertir su puerto en un enlace Trunk 802.1Q (**VLAN Hopping**) o secuestrar el rol de **Root Bridge STP**. Este módulo analiza cada vector y su defensa exacta en Cisco IOS.

## Vectores de Capa 2 y su contramedida precisa en Cisco IOS

| Protocolo / Vector | Cómo lo explota el atacante | Impacto en la red | Hardening Cisco IOS obligatorio |
| :--- | :--- | :--- | :--- |
| **CDP / LLDP** | Escucha pasiva (`tcpdump`/`yersinia`) de tramas multicast L2 | Expone hostname, plataforma, IP de gestión, versión exacta IOS y VLAN nativa | `no cdp enable` y `no lldp transmit` / `receive` en puertos de acceso |
| **DTP (`Switch Spoofing`)** | Envía tramas DTP `Desirable` contra puertos en `dynamic auto`/`desirable` | Negocia un trunk 802.1Q y accede a todas las VLANs corporativas | `switchport mode access` + `switchport nonegotiate` |
| **Double Tagging 802.1Q** | Envía trama con doble etiqueta (VLAN nativa + VLAN objetivo) | Salto unidireccional hacia otra VLAN si el trunk comparte VLAN nativa de usuario | Cambiar VLAN nativa (`switchport trunk native vlan 999`) + `vlan dot1q tag native` |
| **STP Root Hijack** | Inyecta BPDUs falsas con prioridad `0` desde herramientas como `yersinia` | Fuerza recálculo STP y desvía tráfico de la VLAN hacia el portátil atacante | `spanning-tree portfast` + `spanning-tree bpduguard enable` (y `guard root` en distribución) |

## Reconocimiento pasivo CDP/LLDP y prueba de vectores en laboratorio

El reconocimiento pasivo no genera alertas en ningún IDS basado en IP porque las tramas CDP (`01:00:0c:cc:cc:cc`) y LLDP (`01:80:c2:00:00:0e`) son transmitidas periódicamente cada 30–60 segundos por el propio switch hacia todos los puertos donde estén activas:

```bash
# 1. Capturar tramas CDP en la interfaz Ethernet sin transmitir nada (EtherType/SNAP 0x2000)
sudo tcpdump -i eth0 -nn -v -s 1500 -c 2 'ether[20:2] == 0x2000'

# 2. Capturar anuncios LLDP (EtherType 0x88cc)
sudo tcpdump -i eth0 -nn -v -s 1500 -c 2 'ether proto 0x88cc'
```

La salida de `tcpdump` expone de inmediato datos críticos que aceleran la fase de explotación:

```text
CDP v2, ttl: 180s, checksum: 692 (unverified)
  Device-ID: 'SW-ACCESO-P1.corp.local'
  Address: IPv4 10.10.99.11
  Port-ID: 'GigabitEthernet0/4'
  Platform: 'Cisco IOSv', Capabilities: Switch IGMP
  Version String: Cisco IOS Software, vios_l2 Software (vios_l2-ADVENTERPRISEK9-M), Version 15.2
  Native VLAN: 1
```

Por su parte, frente a un puerto dejado en modo `dynamic desirable` o `dynamic auto` (valor de fábrica en muchos Catalyst clásicos), una herramienta L2 como `yersinia -G` (o `yersinia dtp -attack 1`) negocia un trunk en segundos. De forma análoga, inyectando BPDUs con Bridge Priority `0` y Bridge ID menor al Root actual, el atacante provoca una reelección **TCN (Topology Change Notification)** y desvía flujos entre switches a través de su enlace.

## Hardening integral L2 en Cisco IOS y verificación

La defensa Blue Team cierra simultáneamente los cuatro vectores en todos los puertos de usuario y protege las fronteras entre switches con **Root Guard**:

```text
! 1. Etiquetar la VLAN nativa en trunks y moverla fuera de la VLAN 1
vlan 999
 name NATIVE_UNUSED
vlan dot1q tag native
!
! 2. Hardening estricto en puertos de acceso hacia usuarios finales
interface range GigabitEthernet0/1 - 12
 description Puertos_Usuario_Hardened
 switchport mode access
 switchport access vlan 10
 switchport nonegotiate
 no cdp enable
 no lldp transmit
 no lldp receive
 spanning-tree portfast
 spanning-tree bpduguard enable
!
! 3. Enlace Trunk entre switches de distribución y acceso secundario
interface GigabitEthernet0/0
 description Trunk_Hacia_Switch_Acceso_Secundario
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,20,99
 switchport nonegotiate
 spanning-tree guard root
```

Para comprobar en auditoría que no queda ningún puerto negociando trunks, filtrando CDP o desprotegido ante BPDUs:

```text
SW1# show interfaces GigabitEthernet0/1 switchport | include Operational Mode|Negotiation
Operational Mode: static access
Negotiation of Trunking: Off

SW1# show spanning-tree interface GigabitEthernet0/1 detail | include Bpdu|portfast
  The port is in the portfast edge mode
  Bpdu guard is enabled

SW1# show cdp interface GigabitEthernet0/1
% CDP is not enabled on interface GigabitEthernet0/1
```

Cuando un atacante intenta enviar una BPDU desde `Gi0/1`, el switch coloca inmediatamente la interfaz en `err-disabled` registrando `%SPANTREE-2-BLOCK_BPDUGUARD: Received BPDU on port Gi0/1 with BPDU Guard enabled. Disabling port.`

## Errores comunes

- **Desactivar CDP globalmente (`no cdp run`) en toda la red sin pensar en teléfonos IP Cisco ni enlaces internos:** muchos teléfonos IP Cisco dependen de CDP o LLDP-MED para descubrir automáticamente la **Voice VLAN**; desactívalo en puertos de PCs/servidores y mantén LLDP/CDP controlado solo donde sea requerido.
- **Confundir `bpduguard` con `bpdufilter`:** `bpdufilter` ignora BPDUs silenciosamente pudiendo crear bucles físicos invisibles si alguien conecta dos switches; en puertos de usuario usa siempre `bpduguard`, que apaga el puerto ante una anomalía.
- **Aplicar `spanning-tree guard root` en el puerto que apunta hacia el Root Bridge real:** Root Guard debe colocarse únicamente en los puertos descendentes (*designated ports*) hacia switches subordinados; si lo colocas en el *root port*, bloqueará el enlace hacia el Root legítimo.
- **Dejar `switchport mode dynamic auto` confiando en que "los PCs no hablan DTP":** cualquier máquina Linux con `yersinia` o Scapy puede generar tramas DTP en cuestión de segundos.

## Checklist antes de avanzar

- [ ] Capturar e interpretar información filtrada por CDP/LLDP usando `tcpdump`.
- [ ] Explicar la diferencia técnica entre *DTP Switch Spoofing* y *802.1Q Double Tagging*.
- [ ] Distinguir cuándo aplicar `bpduguard enable` (acceso) frente a `guard root` (frontera entre switches).
- [ ] Verificar el endurecimiento completo con `show interfaces switchport`, `show cdp interface` y `show spanning-tree detail`.
