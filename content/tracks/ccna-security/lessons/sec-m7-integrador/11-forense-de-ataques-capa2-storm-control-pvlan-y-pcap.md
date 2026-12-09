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
## Para qué sirve este tema

Incluso en redes con ACLs perimetrales y autenticación 802.1X, un incidente en la capa de acceso —un bucle físico, un equipo infectado generando tormentas de broadcast, movimiento lateral entre servidores en la misma DMZ o un ataque ARP Spoofing— puede degradar o comprometer toda la subred en segundos. Integrar **Storm Control** y **Private VLANs (PVLAN)** para contener la propagación en Capa 2 junto con **análisis forense de capturas PCAP mediante `tshark` y Wireshark** cierra el ciclo completo entre prevención y respuesta a incidentes.

## Microsegmentación y contención L2: Storm Control y Private VLANs

Las Private VLANs resuelven un problema clásico de DMZ y redes de invitados: varios servidores o clientes comparten la misma subred IP (ahorrando direccionamiento y gateways), pero **no deben comunicarse directamente entre sí en Capa 2**. Para lograrlo, una **Primary VLAN** se divide en **Secondary VLANs** con reglas estrictas de conmutación:

| Tipo de puerto / VLAN PVLAN | Con qué puertos puede comunicarse en L2 | Caso de uso habitual |
| :--- | :--- | :--- |
| **Promiscuous (`primary`)** | Con **todos** los puertos Isolated y Community de su PVLAN | Puerto hacia el firewall, router gateway o servidor de monitoreo central |
| **Isolated (`isolated`)** | **Únicamente** con puertos Promiscuous (nunca con otro Isolated ni Community) | Clientes Wi-Fi invitados, hoteles, servidores web DMZ independientes |
| **Community (`community`)** | Con puertos de **su misma Community** y con Promiscuous | Clúster de dos nodos web que replican estado entre sí pero aislados del resto |

Por su parte, **Storm Control** supervisa durante intervalos de 1 segundo el tráfico **broadcast**, **multicast** o **unicast desconocido** entrante en cada puerto. Si supera el umbral configurado (por porcentaje de ancho de banda del enlace, `bps` o `pps`), el switch descarta el exceso y opcionalmente dispara un trap SNMP o apaga el puerto (`action shutdown`).

## Configuración de Storm Control y PVLAN en Cisco IOS

La configuración de Private VLANs exige que el switch opere en `vtp mode transparent` (o VTPv3), ya que VTPv1/v2 no propagan mapeos PVLAN:

```text
! 1. Requisito previo para Private VLANs
vtp mode transparent
!
! 2. Definir VLANs secundarias y asociarlas a la VLAN primaria 100
vlan 101
 name DMZ_ISOLATED
 private-vlan isolated
!
vlan 102
 name DMZ_CLUSTER_WEB
 private-vlan community
!
vlan 100
 name DMZ_PRIMARY
 private-vlan primary
 private-vlan association 101,102
!
! 3. Puerto Promiscuous hacia el Firewall / Gateway + Storm Control
interface GigabitEthernet0/1
 description Uplink_Firewall_DMZ
 switchport mode private-vlan promiscuous
 switchport private-vlan mapping 100 101,102
 storm-control broadcast level 10.00
 storm-control multicast level 15.00
 storm-control action trap
!
! 4. Puertos de servidores aislados (Isolated) y clúster (Community)
interface GigabitEthernet0/2
 description Servidor_Aislado_DMZ
 switchport mode private-vlan host
 switchport private-vlan host-association 100 101
 storm-control broadcast level 5.00
 storm-control action shutdown
!
interface range GigabitEthernet0/3 - 4
 description Nodos_Cluster_Community
 switchport mode private-vlan host
 switchport private-vlan host-association 100 102
```

Con `show vlan private-vlan` y `show storm-control broadcast` se confirma que la asociación primaria-secundaria está activa y que el estado de los contadores permanece en `Link Status: Forwarding`.

## Análisis forense de incidentes en PCAP con `tshark`

Cuando un sensor SPAN/RSPAN o `tcpdump` entrega un archivo `.pcap` durante un incidente, el analista Blue Team necesita identificar rápidamente el vector, la IP/MAC atacante y las credenciales o activos comprometidos utilizando filtros de visualización precisos en `tshark`:

```bash
# 1. Detectar anomalías ARP Spoofing / respuestas ARP gratuitas o MACs duplicadas
tshark -r incidente.pcap -Y "arp.duplicate-address-detected or arp.opcode == 2" \
  -T fields -e frame.time_utc -e eth.src -e arp.src.proto_ipv4 -e arp.dst.proto_ipv4

# 2. Identificar escaneos TCP SYN o SYN Flood (SYN=1 sin ACK) ordenados por origen
tshark -r incidente.pcap -Y "tcp.flags.syn == 1 and tcp.flags.ack == 0" \
  -T fields -e ip.src | sort | uniq -c | sort -nr | head -n 10

# 3. Buscar credenciales en texto claro (HTTP Basic, FTP PASS, Telnet)
tshark -r incidente.pcap -Y "http.authorization or ftp.request.command == PASS or telnet"

# 4. Reconstruir el flujo TCP completo de una sesión comprometida (stream 0)
tshark -r incidente.pcap -q -z follow,tcp,ascii,0

# 5. Identificar picos de fuerza bruta SSH o DNS tunneling (consultas largas)
tshark -r incidente.pcap -Y "dns.qry.name" -T fields -e ip.src -e dns.qry.name | awk 'length($2) > 45'
```

Un flujo de respuesta ordenado correlaciona los timestamps UTC del PCAP con las tablas MAC del switch (`show mac address-table address <MAC>`) y los registros Syslog del firewall. Si una misma IP del gateway aparece asociada a dos direcciones MAC distintas en los `ARP Reply` (`arp.opcode == 2`), el analista localiza el puerto físico de la MAC intrusa, la aísla administrativamente y verifica que **DHCP Snooping + DAI** queden activos en esa VLAN.

## Errores comunes

- **Intentar crear `private-vlan` con VTP en modo Server/Client v1 o v2:** Cisco IOS rechaza el comando hasta ejecutar `vtp mode transparent`.
- **Olvidar incluir todas las sub-VLANs en `switchport private-vlan mapping <primary> <sec-list>` en el puerto promiscuous:** si añades una nueva VLAN `community` `103` y no la agregas al mapping del gateway, los hosts de esa comunidad quedarán incomunicados con Internet y el resto de redes.
- **Fijar `storm-control broadcast level` demasiado bajo (ej. `0.50%`) en enlaces de distribución o con `action shutdown` sin automatización:** una ráfaga legítima de ARP/DHCP tras un reinicio masivo de PCs puede tumbar un trunk entero.
- **Confundir filtros de captura BPF (`tcp port 80`) con filtros de visualización de Wireshark/tshark (`-Y "tcp.port == 80"`):** usar sintaxis BPF dentro de `-Y` arroja error de sintaxis durante el análisis forense urgente.

## Checklist antes de avanzar

- [ ] Diferenciar puertos `promiscuous`, `isolated` y `community` en una arquitectura Private VLAN.
- [ ] Configurar `vtp mode transparent`, mapeos PVLAN y umbrales `storm-control` en Cisco IOS.
- [ ] Extraer indicadores de ARP spoofing, TCP SYN scan y credenciales claras desde archivos `.pcap` con `tshark`.
- [ ] Correlacionar la MAC atacante detectada en captura con `show mac address-table` para aislar el puerto físico comprometido.
