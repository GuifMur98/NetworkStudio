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
## Vectores Clásicos de Capa 2 en Pentesting Interno
Incluso sin credenciales, una máquina conectada a una toma Ethernet sin hardening puede observar:
1. **Reconocimiento pasivo CDP/LLDP:** Capturando con `tcpdump -i ens3 -nn -v -s 1500 'ether[20:2] == 0x2000'` el atacante lee modelo de switch, versión IOS exacta e IP de administración.
2. **DTP Switch Spoofing:** Si el puerto sigue en `dynamic desirable/auto`, emitir DTP negocia un Trunk y abre acceso a todas las VLANs.
3. **STP Root Hijack:** Inyectando BPDUs inferiores en prioridad, todo el tráfico de la VLAN podría desviarse por el puerto del atacante.

## Receta Exacta de Mitigación L2 (Blue Team)
```text
interface range GigabitEthernet0/1 - 10
 switchport mode access
 switchport access vlan 10
 switchport nonegotiate
 no cdp enable
 spanning-tree portfast
 spanning-tree bpduguard enable
```
Y en enlaces trunk hacia switches secundarios: `spanning-tree guard root`.
