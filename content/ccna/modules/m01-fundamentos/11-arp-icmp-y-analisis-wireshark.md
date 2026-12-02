---
title: "ARP, ICMP y Análisis de Tráfico en Vivo con Wireshark"
order: 11
duration: 45
objectives:
  - "Explicar paso a paso la resolución ARP (Broadcast FF:FF:FF:FF:FF:FF y Unicast Reply) dentro y fuera de la subred."
  - "Diferenciar mensajes ICMP esenciales (Echo Request/Reply, Time Exceeded, Destination Unreachable, Redirect)."
  - "Aplicar filtros de visualización Wireshark/PCAP en el inspector integrado de NetworkStudio para diagnosticar fallos de red."
examTopics: ["1.3", "1.4", "1.11"]
lab: "lab-37-wireshark-arp-icmp-dhcp"
quiz:
  - q: "¿Qué dirección MAC destino utiliza la trama Ethernet de una solicitud ARP Request en IPv4?"
    options:
      - "FF:FF:FF:FF:FF:FF (Broadcast Capa 2)"
      - "01:00:5E:00:00:01 (Multicast)"
      - "00:00:00:00:00:00 (Nula)"
      - "La MAC del Default Gateway siempre"
    answer: 0
    explain: "ARP Request se difunde por todo el dominio de broadcast (FF:FF:FF:FF:FF:FF) para que únicamente el host propietario responda con su MAC mediante ARP Reply Unicast."
  - q: "Cuando PC1 (192.168.10.10/24) envía un paquete hacia 8.8.8.8, ¿para qué IP solicita resolución ARP en su LAN?"
    options:
      - "Para la IP de su Default Gateway (ej. 192.168.10.1)"
      - "Directamente para la IP 8.8.8.8"
      - "Para el servidor DNS secundario"
      - "Para la IP de broadcast 192.168.10.255"
    answer: 0
    explain: "Como 8.8.8.8 pertenece a una red remota, el host encapsula la trama Ethernet hacia la MAC del router puerta de enlace predeterminada."
  - q: "¿Qué código ICMP devuelve un router intermedio al recibir un paquete cuyo campo TTL llega a 0 durante un traceroute?"
    options:
      - "ICMP Type 11 (Time Exceeded)"
      - "ICMP Type 0 (Echo Reply)"
      - "ICMP Type 3 Code 3 (Port Unreachable)"
      - "ICMP Type 5 (Redirect)"
    answer: 0
    explain: "Traceroute incrementa TTL desde 1; cada router que decrementa TTL a 0 responde con ICMP Type 11 Time Exceeded."
  - q: "¿Qué protocolo sustituye a ARP para resolución de vecinos IPv6 -> MAC eliminando el broadcast Ethernet?"
    options:
      - "NDP (Neighbor Discovery Protocol) usando ICMPv6 Neighbor Solicitation/Advertisement multicast"
      - "RARP sobre tramas IEEE 802.3"
      - "IGMPv3 Snooping"
      - "LLDP-MED"
    answer: 0
    explain: "IPv6 carece de broadcast y usa ICMPv6 NDP (tipos 135 y 136) con direcciones Solicited-Node Multicast ff02::1:ffXX:XXXX."
---
## Para qué sirve este tema

Todo ingeniero NOC necesita leer lo que realmente circula por el cable cuando el ping falla. Comprender la interacción entre **ARP (Capa 2/3)**, **ICMP (diagnóstico IP)** y **capturas PCAP** permite identificar en segundos si un fallo se debe a una máscara incorrecta, ausencia de puerta de enlace, bloqueo por ACL o bucle L3.

## 1. Flujo Completo de Resolución ARP y Proxy ARP

Antes de transmitir un paquete IPv4 sobre Ethernet, el emisor verifica su tabla ARP local:

| Escenario | Destino IP del Paquete | Consulta ARP Emitida | Respuesta Esperada |
| :--- | :--- | :--- | :--- |
| Misma subred | `192.168.10.20` | Who has `192.168.10.20`? | Unicast ARP Reply de `.20` |
| Red remota (con gateway) | `10.50.0.10` | Who has `192.168.10.1` (GW)? | MAC del router local |
| Red remota (sin gateway, Cisco) | `10.50.0.10` | Who has `10.50.0.10`? | Router responde con su MAC si `ip proxy-arp` activo |

```cisco
R1# show ip arp
R1# clear arp-cache
R1(config-if)# no ip proxy-arp
```

## 2. Mensajes ICMP Clave para Troubleshooting

- **Echo Request (Type 8) / Echo Reply (Type 0):** verificación básica bidireccional (`ping`). Si llega Request y no vuelve Reply, revisar ruta de retorno o firewall stateful.
- **Destination Unreachable (Type 3):** Code 0 (Network unreachable — falta ruta), Code 1 (Host unreachable — falló ARP en último salto), Code 13 (Administratively prohibited — filtrado explícito por ACL).
- **Time Exceeded (Type 11):** base de `traceroute` o indicador de bucle de enrutamiento (routing loop).

```text
PC1 (TTL=1) ---> [R1] --(TTL=0, descarta)--> ICMP Type 11 Time Exceeded hacia PC1
PC1 (TTL=2) ---> [R1] ---> [R2] --(TTL=0)--> ICMP Type 11 Time Exceeded hacia PC1
```

## 3. Lectura de Tramas en Wireshark y Capturas PCAP

En **NetworkStudio**, haciendo **clic derecho sobre cualquier enlace** del diagrama GNS3 puedes iniciar una captura en vivo o descargar el `.pcap`:

1. Filtra por `arp` para detectar solicitudes sin respuesta o conflictos de IP duplicada (Gratuitous ARP).
2. Filtra por `icmp` o `udp.port == 67 || udp.port == 68` (DHCP DORA) para verificar en qué paso exacto se corta el flujo.
3. Revisa **MAC origen/destino** e **IP origen/destino** en paralelo: en tránsito L3 las MAC cambian en cada salto, mientras las IP permanecen invariables (salvo NAT).

## Errores comunes

- Creer que las MAC origen y destino se mantienen iguales de extremo a extremo al atravesar routers.
- Olvidar que `clear arp-cache` en Cisco genera ARP Requests nuevos únicamente al cursarse tráfico nuevo.
- Confundir `Destination Host Unreachable` (fallo ARP final) con `Request timed out` (descarte silencioso por firewall o falta de retorno).

## Checklist antes de avanzar

- [ ] Diferenciar cuándo ARP resuelve la IP del host final vs la IP del Default Gateway.
- [ ] Interpretar `Time Exceeded`, `Code 1 Host Unreachable` y `Code 13 Administratively Prohibited`.
- [ ] Capturar y descargar un `.pcap` desde el visor de topología de NetworkStudio.
