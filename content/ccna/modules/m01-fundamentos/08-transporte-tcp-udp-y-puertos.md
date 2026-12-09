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

La **Capa 4 (Transporte)** del modelo OSI y TCP/IP permite que múltiples aplicaciones compartan la misma interfaz física mediante **multiplexación por puertos** y decide si el tráfico requiere entrega confiable y ordenada (**TCP**) o mínima latencia (**UDP**). Dominar estos mecanismos y sus puertos bien conocidos es clave en CCNA 200-301 v1.1 para diseñar ACLs, reglas de firewall y diagnosticar sesiones en Cisco IOS.

## TCP: confiabilidad, handshake y control de flujo

**TCP (Transmission Control Protocol — RFC 9293)** ofrece transporte orientado a conexión con cabecera mínima de **20 bytes**:

1. **Three-Way Handshake**: Cliente y servidor sincronizan números de secuencia iniciales (ISN) y opciones como MSS (`SYN` → `SYN, ACK` → `ACK`) antes de intercambiar datos de aplicación.
2. **Recuperación de pérdidas y orden**: Cada segmento lleva `Sequence Number` y espera un `ACK` acumulativo. Si expira el temporizador de retransmisión o llegan tres ACK duplicados, el emisor reenvía el segmento perdido.
3. **Control de flujo (Windowing)**: El receptor anuncia su `Window Size` (búfer disponible) mediante ventana deslizante para evitar saturación en enlaces lentos.
4. **Cierre de sesión**: Se realiza de forma ordenada con cuatro pasos `FIN` / `ACK` en cada sentido, o inmediata mediante `RST`.

```text
Cliente                                   Servidor
  | -------- SYN (Seq=100) -------------> |   1. Inicio de sesión
  | <------- SYN, ACK (Seq=300, Ack=101)- |   2. Sincronización mutua
  | -------- ACK (Seq=101, Ack=301) ----> |   3. Sesión ESTABLISHED
  | ======== DATOS (HTTP / SSH) ========= |   Control por Window Size
  | -------- FIN, ACK ------------------> |   4. Cierre ordenado
```

## UDP y multiplexación por rangos de puertos

**UDP (User Datagram Protocol — RFC 768)** es un protocolo sin conexión (*connectionless*) de mejor esfuerzo (*best-effort*) con cabecera fija de apenas **8 bytes**. Al omitir handshake, acuses de recibo y retransmisiones en Capa 4, resulta idóneo para tráfico en tiempo real sensible al *jitter* (**VoIP RTP**, videoconferencia, streaming) y transacciones cortas donde la aplicación reintenta por su cuenta (**DNS**, **DHCP**, **NTP**, **SNMP**, **TFTP**).

IANA divide los **65 536 puertos** (16 bits) en tres rangos operativos:
- **Well-Known (`0–1023`)**: Servicios estándar de servidor (SSH, HTTP, DNS, SNMP).
- **Registered (`1024–49151`)**: Aplicaciones registradas (RADIUS `1812`, bases de datos).
- **Dynamic / Ephemeral (`49152–65535`)**: Asignados por el sistema operativo cliente como puerto origen de cada conexión saliente, formando junto a IP origen/destino y protocolo una tupla única por flujo.

## Tabla maestra de puertos CCNA y verificación

| Protocolo | Transporte | Puerto(s) | Uso principal |
| :--- | :---: | :--- | :--- |
| **FTP** | TCP | `20` (datos), `21` (control) | Transferencia de archivos autenticada |
| **SSH / SCP** | TCP | `22` | Administración remota y copia cifrada |
| **Telnet** | TCP | `23` | Administración remota en texto claro |
| **SMTP** | TCP | `25` | Envío de correo electrónico |
| **DNS** | UDP / TCP | `53` | Consultas (UDP) y transferencia de zona (TCP) |
| **DHCP** | UDP | `67` (servidor), `68` (cliente) | Asignación dinámica de parámetros IP |
| **TFTP** | UDP | `69` | Copia ligera de imágenes IOS y configs |
| **HTTP / HTTPS** | TCP | `80` / `443` | Tráfico web y APIs REST / RESTCONF |
| **NTP** | UDP | `123` | Sincronización horaria de red |
| **SNMP** | UDP | `161` (consultas), `162` (traps) | Monitoreo y envío de alertas |
| **BGP** | TCP | `179` | Enrutamiento entre sistemas autónomos |
| **Syslog** | UDP | `514` | Registro centralizado de eventos |
| **RADIUS / TACACS+** | UDP / TCP | `1812–1813` / `49` | Autenticación centralizada AAA |

En Cisco IOS puedes auditar sesiones TCP establecidas y sockets UDP abiertos:

```text
R1# show tcp brief
TCB       Local Address               Foreign Address             (state)
64A81210  192.168.10.1.22             192.168.10.50.54321         ESTAB

R1# show ip sockets
Proto    Remote      Port      Local       Port  In Out Stat TTY OutputIF
 17   0.0.0.0           0  192.168.10.1     123   0   0 22111   0
```

## Errores comunes

- **Invertir los puertos DHCP 67 y 68 en ACLs**: El cliente envía desde UDP origen `68` hacia UDP destino `67` en el servidor.
- **Asumir que DNS usa exclusivamente UDP**: Las consultas estándar van por UDP `53`, pero respuestas largas y transferencias de zona emplean TCP `53`.
- **Filtrar el puerto origen cliente como si fuera un puerto fijo**: El cliente usa siempre un puerto efímero (`49152–65535`) hacia el puerto bien conocido del servidor.
- **Permitir Telnet o TFTP sin cifrado en redes productivas**: Exponen credenciales e imágenes; sustitúyelos por SSH y SCP/HTTPS.

## Checklist antes de avanzar

- [ ] Diferencio TCP (confiable, orientado a conexión) frente a UDP (sin conexión, 8 bytes).
- [ ] Trazo el Three-Way Handshake (`SYN`, `SYN-ACK`, `ACK`) y el cierre `FIN`/`RST`.
- [ ] Explico cómo `Window Size` regula el control de flujo mediante ventana deslizante.
- [ ] Distingo rangos Well-Known (`0–1023`), Registered (`1024–49151`) y Ephemeral (`49152–65535`).
- [ ] Memorizo los puertos esenciales CCNA (`20/21`, `22`, `23`, `49`, `53`, `67/68`, `69`, `123`, `161/162`, `514`).
