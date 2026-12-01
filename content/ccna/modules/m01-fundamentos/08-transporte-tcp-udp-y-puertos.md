---
title: "Capa de Transporte: TCP vs UDP, Three-Way Handshake y Puertos"
order: 8
duration: 45
objectives:
  - "Diferenciar el funcionamiento orientado a conexión de TCP frente al envío sin conexión de UDP (Topic 1.5)."
  - "Explicar el Three-Way Handshake (SYN, SYN-ACK, ACK), números de secuencia, windowing y recuperación de segmentos perdidos."
  - "Memorizar los números de puerto TCP y UDP más evaluados en el examen CCNA 200-301."
examTopics: ["1.5", "1.5.a", "1.5.b"]
quiz:
  - q: "¿Cuál es la secuencia exacta de flags durante el establecimiento de una sesión TCP (Three-Way Handshake)?"
    options:
      - "SYN -> SYN-ACK -> ACK"
      - "SYN -> ACK -> FIN"
      - "ACK -> SYN -> SYN-ACK"
      - "HELLO -> EXCHANGE -> ESTABLISHED"
    answer: 0
    explain: "El cliente inicia enviando un segmento SYN, el servidor responde con SYN-ACK y el cliente confirma con ACK antes de transferir datos de aplicación."
  - q: "¿Qué campo de la cabecera TCP permite el control de flujo dinámico indicando cuántos bytes puede recibir el receptor sin saturar su búfer?"
    options:
      - "Window Size (Tamaño de Ventana)"
      - "Time To Live (TTL)"
      - "Sequence Number"
      - "Type of Service (ToS)"
    answer: 0
    explain: "El campo Window Size implementa el mecanismo de ventana deslizante (Sliding Window), permitiendo ajustar la cantidad de datos enviados antes de esperar un ACK."
  - q: "¿Qué par de protocolos de aplicación utilizan exclusivamente UDP en condiciones estándar?"
    options:
      - "TFTP (puerto 69), SNMP (161/162), DHCP (67/68) y NTP (123)"
      - "SSH (22), HTTPS (443) y BGP (179)"
      - "FTP (20/21), Telnet (23) y SMTP (25)"
      - "HTTP (80), POP3 (110) y IMAP (143)"
    answer: 0
    explain: "TFTP, SNMP, DHCP y NTP priorizan baja sobrecarga y rapidez sobre UDP, delegando cualquier reintento a la propia aplicación."
  - q: "¿Qué rango corresponde a los Puertos Bien Conocidos (Well-Known Ports) asignados por IANA?"
    options:
      - "0 a 1023"
      - "1024 a 49151"
      - "49152 a 65535"
      - "1 a 255"
    answer: 0
    explain: "Los puertos 0–1023 son Well-Known Ports, 1024–49151 son Registered Ports y 49152–65535 son Dynamic/Private (Efímeros)."
---

## Para qué sirve este tema

La **Capa 4 (Transporte)** del modelo OSI y TCP/IP permite que múltiples aplicaciones compartan simultáneamente la misma interfaz física de red (**multiplexación por puertos**) y decide si el envío requiere entrega garantizada (**TCP**) o mínima latencia (**UDP**).

## 1. TCP (Transmission Control Protocol — RFC 9293)

TCP ofrece transporte **confiable, ordenado y orientado a conexión**:
- **Three-Way Handshake**: Negocia números de secuencia iniciales (ISN) y tamaño de ventana (`SYN` → `SYN, ACK` → `ACK`).
- **Control de Flujo (Windowing)**: El receptor anuncia su `Window Size`; si hay congestión o pérdida, la ventana se reduce para evitar desbordamiento.
- **Recuperación de errores**: Todo segmento lleva `Sequence Number` y espera un `Acknowledgment` (ACK). Si expira el temporizador de retransmisión, el emisor reenvía únicamente el segmento perdido.
- **Cierre ordenado**: Utiliza el intercambio de 4 pasos `FIN` / `ACK` en cada sentido (o `RST` para abortar inmediatamente).

```text
Cliente                                   Servidor
  | -------- SYN (Seq=100) -------------> |
  | <------- SYN, ACK (Seq=300, Ack=101)- |
  | -------- ACK (Seq=101, Ack=301) ----> |
  | ======== SESIÓN ESTABLECIDA ========= |
```

## 2. UDP (User Datagram Protocol — RFC 768)

UDP es un protocolo **sin conexión (connectionless)** y de **mejor esfuerzo (best-effort)** con cabecera fija de apenas **8 bytes** (frente a los 20 bytes mínimos de TCP):
- No establece sesión previa ni garantiza el orden o la entrega.
- Es ideal para tráfico sensible al retardo o al jitter (**VoIP RTP**, videoconferencia, streaming, gaming) y consultas breves de solicitud-respuesta (**DNS**, **DHCP**, **NTP**, **SNMP**, **TFTP**).

## 3. Tabla Maestra de Puertos CCNA

| Protocolo | Transporte | Puerto(s) | Uso Principal |
| :--- | :--- | :--- | :--- |
| **FTP** | TCP | `20` (datos), `21` (control) | Transferencia de archivos autenticada |
| **SSH / SCP** | TCP | `22` | Administración remota cifrada |
| **Telnet** | TCP | `23` | Administración remota en texto plano |
| **SMTP** | TCP | `25` | Envío de correo electrónico |
| **DNS** | UDP / TCP | `53` | Consultas (UDP) y transferencia de zona (TCP) |
| **DHCP** | UDP | `67` (servidor), `68` (cliente) | Asignación dinámica de IP |
| **TFTP** | UDP | `69` | Copia ligera de imágenes IOS y configs |
| **HTTP / HTTPS** | TCP | `80` / `443` | Tráfico web y APIs REST / RESTCONF |
| **NTP** | UDP | `123` | Sincronización horaria de red |
| **SNMP** | UDP | `161` (consultas), `162` (traps) | Monitoreo y alertas de red |
| **BGP** | TCP | `179` | Enrutamiento inter-AS en Internet |
| **Syslog** | UDP | `514` | Envío centralizado de eventos y logs |
| **RADIUS / TACACS+** | UDP / TCP | `1812-1813` / `49` | Autenticación centralizada AAA |
