---
title: "Defensa Profunda Capa 2 y Análisis Forense de Incidentes con Wireshark/Tshark"
order: 11
duration: 45
objectives:
  - "Prevenir saturación por tormentas de broadcast/multicast/unicast desconocido mediante `storm-control` en switches Cisco."
  - "Implementar Private VLANs (Isolated, Community, Promiscuous) para microsegmentación L2 dentro de una misma subred."
  - "Reconstruir indicadores de ataque reales (ARP spoofing, SYN flood, fuerza bruta SSH/HTTP) analizando archivos PCAP con tshark/Wireshark."
examTopics: ["Storm-Control", "PVLAN", "Forense-PCAP"]
lab: "sec-32-forense-ataques-wireshark-hardening"
quiz:
  - q: "¿Qué protege `storm-control broadcast level 10.00` configurado en un puerto de switch Cisco?"
    options:
      - "Limita el tráfico broadcast entrante al 10% del ancho de banda del puerto (o bps/pps) evitando que un bucle o malware colapse el switch"
      - "Bloquea todo DHCP por defecto"
      - "Desactiva Spanning Tree completamente"
      - "Aumenta el MTU a 9000 bytes"
    answer: 0
    explain: "Storm-control mide la tasa por intervalo de 1 segundo y descarta exceso o dispara `action shutdown/trap`."
  - q: "En una **Private VLAN (PVLAN)**, ¿entre qué puertos pueden comunicarse los hosts sin salir por el router?"
    options:
      - "Un puerto **Isolated** solo habla con puertos **Promiscuous**; puertos **Community** hablan entre sí dentro de la misma comunidad y con **Promiscuous**"
      - "Isolated habla con todos los otros Isolated"
      - "Promiscuous no puede hablar con nadie"
      - "No existen puertos Isolated"
    answer: 0
    explain: "Las PVLAN permiten aislar servidores en una DMZ o clientes en un hotel compartiendo la misma subred IP."
  - q: "¿Qué filtro de visualización en Wireshark/tshark revela rápidamente múltiples intentos de escaneo TCP SYN abiertos sin completar handshake?"
    options:
      - "tcp.flags.syn == 1 && tcp.flags.ack == 0"
      - "arp.opcode == 2"
      - "icmp.type == 8"
      - "dns.qry.type == 1"
    answer: 0
    explain: "Contar los SYN puros (`syn==1 && ack==0`) sin respuesta SYN-ACK/ACK correspondiente evidencia un SYN Scan o SYN Flood."
  - q: "¿Qué anomalía en una captura PCAP confirma inmediatamente un ataque **ARP Spoofing / MitM**?"
    options:
      - "Múltiples paquetes `ARP Reply` gratuitos asociando la IP del gateway a una dirección MAC no autorizada (o cambios repentinos de MAC para la IP del router)"
      - "Paquetes TCP con puerto destino 443"
      - "Tramas CDP cada 60 segundos"
      - "Consultas DNS AAAA"
    answer: 0
    explain: "Wireshark incluso resalta alertas `Duplicate IP address detected` cuando detecta dos MACs reclamando la IP del default gateway."
---
## Hardening de Acceso L2 Avanzado: Storm-Control y PVLANs
Además de Port Security, DHCP Snooping y DAI, los switches de distribución y DMZ requieren protección frente a saturación física y movimiento lateral dentro de una misma VLAN:
- **Storm Control:**
```text
interface GigabitEthernet0/1
 storm-control broadcast level 10.00
 storm-control multicast level 15.00
 storm-control action trap
```
- **Private VLANs (PVLAN):** Dividen una VLAN primaria (`primary`) en sub-VLANs `isolated` (ningún vecino L2 se ve entre sí, solo al router en puerto `promiscuous`) y `community` (grupos cerrados entre servidores acoplados). Requiere `vtp mode transparent`.

## Forense de Red en Línea de Comandos (`tshark`)
Durante un incidente en GNS3 o producción, capturar tráfico y extraer métricas es determinante:
- **Detectar ARP Spoofing:** `tshark -r captura.pcap -Y "arp.duplicate-address-detected or arp.opcode == 2"`
- **Top IPs generando TCP SYN Scans:** `tshark -r captura.pcap -Y "tcp.flags.syn==1 and tcp.flags.ack==0" -T fields -e ip.src | sort | uniq -c | sort -nr`
- **Credenciales claras HTTP/Telnet/FTP:** `tshark -r captura.pcap -Y "telnet or ftp or http.authorization"`
El analista Blue Team documenta la IP/MAC atacante, timestamps UTC y aplica inmediatamente ACLs/DAI/blocking en el switch o firewall.
