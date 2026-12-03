---
title: "pfSense NGFW (FreeBSD PF): Reglas Stateful, NAT, Snort IDS y OpenVPN"
order: 10
duration: 40
objectives:
  - "Desplegar pfSense CE en entornos virtualizados GNS3 asignando interfaces WAN/LAN y DHCP/NAT automático."
  - "Aplicar reglas de firewall stateful basadas en Alias y evaluar el orden Top-Down de FreeBSD Packet Filter (`pf`)."
  - "Integrar túneles OpenVPN SSL/TLS y paquetes IDS/IPS Snort/Suricata en el perímetro Open Source."
examTopics: ["pfSense", "OpenVPN", "FreeBSD-PF"]
lab: "sec-30-pfsense-ngfw-y-openvpn"
quiz:
  - q: "¿Sobre qué motor de firewall del kernel está construido pfSense?"
    options:
      - "FreeBSD Packet Filter (`pf`)"
      - "Netfilter iptables de Linux"
      - "Windows Filtering Platform"
      - "Cisco LINA"
    answer: 0
    explain: "pfSense utiliza FreeBSD y el motor `pf` (Packet Filter) con tablas de estado de alta eficiencia."
  - q: "En pfSense, ¿en qué orden se evalúan las reglas configuradas en una interfaz como LAN o WAN?"
    options:
      - "Primero Floating Rules (Quick), luego reglas de la interfaz de arriba hacia abajo hasta la primera coincidencia (First Match)"
      - "De abajo hacia arriba"
      - "Por tamaño de IP alfabético"
      - "Únicamente la última regla aplica"
    answer: 0
    explain: "pfSense usa estrategia First Match Top-Down por interfaz (excepto Floating rules sin marcar Quick)."
  - q: "¿Qué mecanismo integrado permite agrupar múltiples IPs, redes o puertos en pfSense para mantener reglas limpias y auditables?"
    options:
      - "Firewall Aliases"
      - "Static ARP entries únicamente"
      - "VTP Pruning"
      - "NAT Reflection"
    answer: 0
    explain: "Los Aliases en pfSense (equivalente a `object-group` en Cisco) simplifican reglas multi-host y listas de puertos."
  - q: "¿Cuál es la interfaz/puerto UDP por defecto empleado por OpenVPN en pfSense?"
    options:
      - "UDP 1194"
      - "TCP 1723"
      - "UDP 5246"
      - "TCP 3389"
    answer: 0
    explain: "OpenVPN opera tradicionalmente sobre UDP 1194 para evitar el problema TCP-over-TCP."
---
## Firewall Open Source de Nivel Empresarial: pfSense CE
**pfSense** demuestra que los principios de firewalling empresarial (zonas, NAT Outbound/Port Forward, VPN Site-to-Site/Remote Access e IDS) no son exclusivos de hardware propietario. Basado en **FreeBSD** y el motor **Packet Filter (`pf`)**, ofrece alto rendimiento y visibilidad completa.

## Flujo de Configuración Inicial en Consola & WebUI
Tras arrancar en GNS3, la consola serial ofrece un menú numerado muy ágil:
- **Opción 1:** Asignar interfaces (`vtnet0` = `WAN`, `vtnet1` = `LAN`, opcional `vtnet2` = `OPT1/DMZ`).
- **Opción 2:** Definir direcciones IP estáticas o DHCP en WAN/LAN.
- **Opción 8:** Abrir **Shell FreeBSD** para diagnósticos en vivo con `pfctl -sr` (reglas activas), `pfctl -ss` (tabla de estados) y `tcpdump -ni vtnet0`.

## Hardening de Reglas, Outbound NAT y OpenVPN
1. **LAN Rules:** De fábrica pfSense crea un `Default allow LAN to any`; en producción debe reemplazarse por reglas mínimas de privilegio usando **Aliases** (`DNS_SERVERS`, `WEB_PORTS`).
2. **WAN Rules:** Bloquea redes privadas RFC1918 (`Block private networks`) y bogons en la interfaz pública.
3. **OpenVPN:** Soporta Peer-to-Peer (TLS Key + Certificados) y Remote Access generando paquetes exportables directamente mediante el paquete `openvpn-client-export`.
