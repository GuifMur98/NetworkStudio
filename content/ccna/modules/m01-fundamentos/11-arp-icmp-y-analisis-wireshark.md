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

Todo ingeniero de operaciones (NOC) necesita leer lo que realmente circula por el cable cuando falla la conectividad. Comprender la interacción paso a paso entre **ARP (Capa 2/3)**, **ICMP (diagnóstico de Capa 3)** y el **análisis de capturas PCAP/Wireshark** permite determinar en segundos si un incidente responde a una máscara mal configurada, ausencia de *default gateway*, bloqueo explícito por ACL, conflicto de IP o falta de ruta de retorno.

## Flujo de resolución ARP y Proxy ARP

Antes de encapsular un paquete IPv4 en una trama Ethernet, el emisor evalúa su propia dirección IP y máscara de subred para decidir qué dirección MAC necesita resolver en su caché ARP local:

| Escenario | Destino IP del paquete | Pregunta ARP emitida | Respuesta esperada |
| :--- | :--- | :--- | :--- |
| **Misma subred** | `192.168.10.20` | Broadcast: ¿Quién tiene `192.168.10.20`? | **ARP Reply Unicast** desde `.20` con su MAC |
| **Red remota (con gateway)** | `10.50.0.10` | Broadcast: ¿Quién tiene `192.168.10.1` (GW)? | **ARP Reply Unicast** del router con la MAC de su interfaz LAN |
| **Red remota (sin gateway, Proxy ARP)** | `10.50.0.10` | Broadcast: ¿Quién tiene `10.50.0.10`? | El router responde con su propia MAC si `ip proxy-arp` está activo |

1. **ARP Request**: Se envía con MAC destino `FF:FF:FF:FF:FF:FF` (broadcast Capa 2) para alcanzar a todos los hosts de la VLAN.
2. **ARP Reply**: Únicamente el dueño de la IP consultada responde por **unicast** hacia la MAC del solicitante, permitiendo que ambos actualicen su caché temporal.
3. **Gratuitous ARP (GARP)**: Un host anuncia su propia IP como origen y destino al levantar una interfaz para detectar conflictos de IP duplicada o actualizar tablas MAC tras un failover (como HSRP/VRRP). En IPv6, todo este proceso desaparece y es reemplazado por **ICMPv6 Neighbor Discovery (NS/NA)** sobre multicast `ff02::1:ff00:0/104`.

```text
R1# show ip arp
Protocol  Address          Age (min)  Hardware Addr   Type   Interface
Internet  192.168.10.1            -   0050.56aa.0001  ARPA   GigabitEthernet0/0
Internet  192.168.10.10           4   0050.56aa.0010  ARPA   GigabitEthernet0/0

R1# clear arp-cache
R1(config-if)# no ip proxy-arp
```

## Mensajes ICMP esenciales para diagnóstico

**ICMP (Internet Control Message Protocol)** transporta control y diagnóstico sobre IP (protocolo `1`). Saber interpretar el tipo y código exacto en `ping`, `traceroute` o Wireshark ahorra horas de pruebas a ciegas:

- **Echo Request (Type 8) y Echo Reply (Type 0)**: Base de `ping`. Si la captura muestra que el `Echo Request` llega al destino pero nunca vuelve el `Echo Reply`, el problema suele ser ausencia de ruta de retorno en el extremo remoto o un firewall local/estatal bloqueando tráfico entrante.
- **Destination Unreachable (Type 3)**:
  - **Code 0 (Network Unreachable)**: Un router intermedio carece de ruta hacia la red destino.
  - **Code 1 (Host Unreachable)**: El último router conoce la subred pero no recibe respuesta ARP del host final (equipo apagado o desconectado).
  - **Code 3 (Port Unreachable)**: El host alcanzó el paquete pero el servicio UDP destino no escucha en ese puerto (usado por `traceroute` en Linux/Cisco al finalizar).
  - **Code 13 (Administratively Prohibited)**: Una ACL o firewall bloqueó el tráfico de forma explícita.
- **Time Exceeded (Type 11)**: Generado cuando un router decrementa el **TTL (Time to Live)** a `0`. Es la base de `traceroute` y también el síntoma clásico de un bucle de enrutamiento L3.
- **Redirect (Type 5)**: Un router informa al host que existe un gateway mejor en el mismo segmento LAN.

```text
PC1 (TTL=1) ---> [R1] --(TTL=0, descarta)--> ICMP Type 11 Time Exceeded hacia PC1
PC1 (TTL=2) ---> [R1] ---> [R2] --(TTL=0)--> ICMP Type 11 Time Exceeded hacia PC1
PC1 (TTL=3) ---> [R1] ---> [R2] ---> [Server] --> ICMP Type 3 Code 3 / Echo Reply
```

## Análisis de tramas en Wireshark y capturas PCAP

En **NetworkStudio**, haciendo **clic derecho sobre cualquier enlace** del laboratorio GNS3 puedes iniciar una captura en vivo o descargar el archivo `.pcap` para analizarlo con filtros de visualización precisos:

- `arp`: detecta solicitudes sin contestación, bucles ARP o alertas de IP duplicada (`Duplicate IP address detected`).
- `icmp`: aísla únicamente paquetes de control y diagnóstico, distinguiendo entre timeouts silenciosos (sin respuesta) y rechazos activos (`Type 3`).
- `udp.port == 67 || udp.port == 68`: inspecciona la secuencia completa **DHCP DORA** (Discover, Offer, Request, ACK) para comprobar si `ip helper-address` reenvía correctamente hacia otro segmento.
- `tcp.flags.syn == 1 && tcp.flags.ack == 0`: localiza intentos de conexión TCP y retransmisiones `SYN` cuando un puerto está filtrado.

Al examinar tramas que cruzan routers, verifica dos columnas en paralelo: las **direcciones IP** origen/destino permanecen constantes de extremo a extremo (salvo traducción NAT), mientras que las **direcciones MAC** origen/destino se reescriben en cada salto de Capa 3.

## Errores comunes

- **Creer que las direcciones MAC viajan intactas de extremo a extremo**: Cada router desencapsula la trama Ethernet entrante, consulta su tabla de rutas y crea una trama nueva con su MAC de salida y la MAC del *next-hop*.
- **Confundir `Destination Host Unreachable` con `Request timed out`**: El primero confirma que un router envió ARP en la subred destino sin respuesta; el segundo indica ausencia de respuesta ICMP (firewall silencioso o ruta de retorno faltante).
- **Dejar `ip proxy-arp` activo sin necesidad**: Enmascara errores de máscara o *default gateway* en los hosts y amplía el tamaño de la caché ARP del router.
- **Olvidar que `clear arp-cache` no regenera entradas hasta que hay tráfico nuevo**: Al limpiar la caché en IOS, las IPs vuelven a resolverse bajo demanda cuando circula un nuevo paquete.

## Checklist antes de avanzar

- [ ] Explico el flujo ARP Request (broadcast) y ARP Reply (unicast) para destinos locales y remotos.
- [ ] Identifico el propósito de Gratuitous ARP y de Proxy ARP en Cisco IOS.
- [ ] Interpreto los mensajes ICMP `Type 0/8`, `Type 3` (códigos 0, 1, 3 y 13) y `Type 11`.
- [ ] Trazo cómo cambian las MACs salto a salto mientras las IPs se conservan en tránsito L3.
- [ ] Aplico filtros Wireshark (`arp`, `icmp`, `udp.port == 67 || udp.port == 68`) sobre capturas PCAP.
