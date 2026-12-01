---
title: "Modelos OSI y TCP/IP, encapsulación y transporte"
order: 2
duration: 40
objectives:
  - "Describir las siete capas OSI y su equivalencia con el modelo TCP/IP."
  - "Explicar el proceso de encapsulación y nombrar la PDU de cada capa."
  - "Diferenciar TCP de UDP y reconocer los puertos de aplicaciones comunes."
examTopics: ["1.1", "1.4"]
quiz:
  - q: "¿En qué capa OSI opera un switch que reenvía tramas por dirección MAC?"
    options:
      - "Capa 1"
      - "Capa 2"
      - "Capa 3"
      - "Capa 4"
    answer: 1
    explain: "El switch de capa 2 usa la tabla MAC y reenvía tramas Ethernet; no modifica direcciones IP."
  - q: "¿Cuál es la PDU de la capa de transporte?"
    options:
      - "Trama"
      - "Paquete"
      - "Segmento (TCP) o datagrama (UDP)"
      - "Bit"
    answer: 2
    explain: "TCP entrega segmentos y UDP datagramas; en capa 3 la PDU es el paquete y en capa 2 la trama."
  - q: "¿Qué protocolo garantiza entrega ordenada y confiable?"
    options:
      - "UDP"
      - "TCP"
      - "ICMP"
      - "ARP"
    answer: 1
    explain: "TCP usa números de secuencia, ACKs y retransmisión; UDP no garantiza entrega ni orden."
  - q: "Un host envía un paquete a 8.8.8.8. ¿Qué destino MAC pone en la trama?"
    options:
      - "La MAC de 8.8.8.8"
      - "La MAC del default gateway"
      - "FF:FF:FF:FF:FF:FF siempre"
      - "La MAC de su propia NIC"
    answer: 1
    explain: "Si el destino no está en la misma subred, el host envía la trama a la MAC de su default gateway."
---

## Por qué dos modelos

El modelo **OSI** es una referencia de siete capas que separa responsabilidades. El modelo
**TCP/IP** es el que realmente implementa Internet y agrupa esas funciones en cuatro o cinco capas.
Cisco suele enseñar cinco: aplicación, transporte, red, enlace de datos y física. Saber mapear uno
sobre otro es un objetivo directo del examen.

| OSI | Función principal | TCP/IP (5 capas) | PDU | Ejemplos |
|---|---|---|---|---|
| 7 Aplicación | Interfaz con el usuario | Aplicación | Datos | HTTP, DNS, SSH |
| 6 Presentación | Formato, cifrado, compresión | Aplicación | Datos | TLS, JPEG |
| 5 Sesión | Diálogo y sesiones | Aplicación | Datos | NetBIOS, RPC |
| 4 Transporte | Entrega extremo a extremo | Transporte | Segmento/datagrama | TCP, UDP |
| 3 Red | Direccionamiento lógico y routing | Red | Paquete | IP, ICMP, OSPF |
| 2 Enlace de datos | Direccionamiento físico y framing | Enlace de datos | Trama | Ethernet, PPP |
| 1 Física | Bits, voltaje, medio | Física | Bit | UTP, fibra, radio |

## Encapsulación

Cuando una aplicación envía datos, cada capa agrega su cabecera. El receptor hace el proceso
inverso, **desencapsulación**.

```text
Aplicación      [ Datos ]
Transporte      [ TCP | Datos ]                  segmento
Red             [ IP | TCP | Datos ]             paquete
Enlace          [ Eth | IP | TCP | Datos | FCS ] trama
Física          101101011010101101...            bits
```

Cada cabecera tiene un propósito concreto:

- **Ethernet**: MAC origen/destino, EtherType, FCS. Se usa solo dentro del enlace local.
- **IP**: IP origen/destino, TTL, protocolo. Permanece de extremo a extremo.
- **TCP/UDP**: puertos origen/destino, control de flujo o checksum.

Las MAC cambian en cada salto; las IP no cambian (salvo NAT). Esa es la diferencia más preguntada
en el examen.

## TCP: conexión y confiabilidad

TCP establece una sesión con un **three-way handshake**:

```text
Cliente                         Servidor
  SYN  ------------------------->
       <-------------------------  SYN, ACK
  ACK  ------------------------->
       conexión establecida
```

Luego usa:

- **Números de secuencia** para ordenar bytes.
- **ACKs** para confirmar recepción.
- **Ventana (window)** para control de flujo: cuántos bytes puede recibir sin confirmar.
- **Retransmisión** cuando no llega un ACK.
- **Four-way termination** con FIN/ACK en ambos sentidos.

TCP es adecuado para HTTP, SSH, FTP, SMTP: tolera mejor la pérdida que la corrupción y necesita
orden. **UDP** no tiene handshake, ACKs ni retransmisión; agrega solo puertos y checksum. Se usa en
DNS (consultas), DHCP, TFTP, VoIP, video en tiempo real y SNMP traps.

| Puerto | Protocolo | Transporte | Uso |
|---|---|---|---|
| 20/21 | FTP | TCP | Datos / control |
| 22 | SSH | TCP | Acceso remoto seguro |
| 23 | Telnet | TCP | Acceso remoto en claro |
| 25 | SMTP | TCP | Envío de correo |
| 53 | DNS | UDP/TCP | Resolución de nombres |
| 67/68 | DHCP | UDP | Servidor / cliente |
| 69 | TFTP | UDP | Transferencia simple |
| 80 | HTTP | TCP | Web |
| 123 | NTP | UDP | Sincronización de hora |
| 161/162 | SNMP | UDP | Consulta / trap |
| 443 | HTTPS | TCP | Web cifrada |
| 514 | Syslog | UDP | Registros |

## Un recorrido completo

Supón que PC1 (192.168.10.10/24) hace `ping 10.20.30.40` y su gateway es 192.168.10.1.

1. La aplicación genera datos; ICMP crea el paquete con IP origen 192.168.10.10 y destino 10.20.30.40.
2. PC1 compara la red destino con su máscara: 10.20.30.0/24 no es local, así que usa el gateway.
3. ARP resuelve la MAC de 192.168.10.1. La trama lleva MAC destino del router y MAC origen de PC1.
4. El switch reenvía por la tabla MAC; el router recibe, desencapsula y consulta su tabla de routing.
5. El router reenvía hacia el siguiente salto con una nueva trama; la IP no cambia.
6. El TTL se decrementa en cada router. Si llega a cero, se descarta y se envía ICMP Time Exceeded.

```text
PC1 ---- SW1 ---- R1 ---- R2 ---- Servidor
MAC cambia:  PC1->R1, R1->R2, R2->Servidor
IP se mantiene: 192.168.10.10 -> 10.20.30.40
```

## Errores comunes

- Decir que la capa de red usa MAC: la MAC es capa 2; la IP es capa 3.
- Pensar que TCP es “más rápido” que UDP: TCP agrega control y por eso suele tener más overhead.
- Confundir puerto con protocolo: el puerto identifica la aplicación; el protocolo de transporte
  define cómo se entrega.
- Olvidar que el switch no modifica la IP ni el TTL.

## Checklist antes de avanzar

- [ ] Puedo nombrar las siete capas OSI en orden y su PDU.
- [ ] Sé qué cabecera agrega cada capa y qué campos son clave.
- [ ] Puedo explicar el three-way handshake sin mirar apuntes.
- [ ] Reconozco los puertos de la tabla y su transporte.
- [ ] Entiendo por qué la MAC cambia en cada salto y la IP no.
