---
title: "Fundamentos de Redes IP: De Capa Física a Enrutamiento"
order: 1
category: "Fundamentos"
description: "Manual integral de ingeniería sobre arquitectura de redes, modelos OSI y TCP/IP, Ethernet, direccionamiento IPv4, cálculo VLSM y conmutación de paquetes."
readTimeMinutes: 35
---

# Manual Completo de Fundamentos de Redes IP

## 1. El Modelo de Referencia OSI y el Modelo TCP/IP

La comunicación de datos a través de una red informática se rige por arquitecturas de capas. Una arquitectura en capas permite la modularidad, donde cada nivel resuelve un conjunto específico de problemas y ofrece servicios a la capa superior mediante interfaces estandarizadas.

### Comparativa de Capas OSI vs TCP/IP

```text
[ Modelo OSI (7 Capas) ]                   [ Modelo TCP/IP (4/5 Capas) ]
7. Aplicación                              5. Aplicación (HTTP, DNS, SSH, BGP, OSPF)
6. Presentación (Cifrado, Formato)          
5. Sesión (Diálogos de conexión)            
4. Transporte (TCP, UDP)                   4. Transporte (TCP, UDP)
3. Red (IP, ICMP, ARP)                     3. Internet / Red (IPv4, IPv6, ICMP)
2. Enlace de Datos (Ethernet, Wi-Fi)       2. Enlace de Datos (Ethernet, 802.11, PPP)
1. Física (Cables, Señales, Bits)          1. Física (Cobre UTP, Fibra Óptica, RF)
```

### Encapsulación y Unidades de Datos de Protocolo (PDU)
A medida que la información desciende desde la aplicación del usuario hacia el medio físico:
1. **Datos (Data)**: Carga útil generada por la aplicación (ej. una petición HTTP `GET /index.html`).
2. **Segmento (Segment - Capa 4)**: Se agrega la cabecera TCP o UDP con los puertos de origen y destino.
3. **Paquete (Packet - Capa 3)**: Se encapsula el segmento con la cabecera IP que contiene las direcciones IP de origen y destino.
4. **Trama (Frame - Capa 2)**: Se agrega la cabecera de enlace (direcciones MAC de origen y destino) y la cola FCS (Frame Check Sequence con CRC32 para detección de errores).
5. **Bits (Capa 1)**: La trama se codifica en impulsos eléctricos, destellos de luz o frecuencias de radio.

---

## 2. Ethernet y la Capa de Enlace de Datos (IEEE 802.3)

Ethernet es el estándar omnipresente para redes de área local cableadas (LAN).

### Formato de la Trama Ethernet II
```text
[ Preámbulo (7 B) + SFD (1 B) ] [ MAC Destino (6 B) ] [ MAC Origen (6 B) ] [ Type (2 B) ] [ Payload (46 - 1500 B) ] [ FCS (4 B) ]
```
- **Dirección MAC (Media Access Control)**: Identificador físico de 48 bits (6 bytes) grabado en la tarjeta de red (NIC).
  - Los primeros 24 bits representan el **OUI (Organizationally Unique Identifier)** asignado al fabricante por el IEEE.
  - Los últimos 24 bits son asignados de forma exclusiva por el fabricante.
  - Ejemplo: `00:1A:2B:3C:4D:5E`.
- **Campo EtherType**: Identifica el protocolo de capa de red contenido en la carga útil.
  - `0x0800`: IPv4
  - `0x86DD`: IPv6
  - `0x0806`: ARP (Address Resolution Protocol)

### Conmutación y la Tabla CAM
Los switches Ethernet operan en capa 2 examinando la dirección **MAC de origen** para aprender dinámicamente en qué puerto físico reside cada dispositivo, guardándolo en la tabla **CAM (Content Addressable Memory)**. Cuando deben reenviar una trama:
- Si la MAC de destino está en la tabla CAM, la conmutan exclusivamente por ese puerto (**Unicast Forwarding**).
- Si la MAC de destino no existe en la tabla (*Unknown Unicast*) o es de difusión (`FF:FF:FF:FF:FF:FF`), la inundan por todos los puertos excepto por el que entró (**Flooding**).

---

## 3. Direccionamiento IPv4 y Subnetting

El protocolo IPv4 (RFC 791) utiliza direcciones lógicas de **32 bits**, divididas en 4 octetos expresados en formato decimal con puntos (ej. `192.168.10.1`).

### Estructura de una Dirección IPv4
Toda dirección IPv4 contiene dos componentes:
$$\text{Dirección IP} = [\text{Porción de Red}] + [\text{Porción de Host}]$$

La **Máscara de Subred** es una secuencia ininterrumpida de bits `1` seguidos de bits `0`. Los bits en `1` fijan la porción de red; los bits en `0` definen el espacio para enumerar hosts.

### Cálculo de Subredes: Las Fórmulas de Oro
Para una máscara que toma $n$ bits prestados de la porción de host:
- Número de subredes utilizables: $2^n$
- Número de hosts utilizables por subred: $2^h - 2$ (donde $h$ es el número de bits en 0, restando la dirección de red y la de broadcast).

### Rango de Direcciones Privadas (RFC 1918)
- **Clase A**: `10.0.0.0` a `10.255.255.255` (`10.0.0.0/8`, 16.7 millones de hosts).
- **Clase B**: `172.16.0.0` a `172.31.255.255` (`172.16.0.0/12`, 16 bloques /16).
- **Clase C**: `192.168.0.0` a `192.168.255.255` (`192.168.0.0/16`, 256 bloques /24).

---

## 4. Capa de Transporte: TCP vs UDP

| Característica | TCP (Transmission Control Protocol) | UDP (User Datagram Protocol) |
|---|---|---|
| **Orientación a conexión** | Sí (Handshake de 3 vías: SYN, SYN-ACK, ACK) | No (Sin conexión previa, envía directamente) |
| **Confiabilidad** | Sí (Acuses de recibo ACK, retransmisiones automáticas) | No (Mejor esfuerzo - Best-effort) |
| **Control de flujo** | Sí (Ventana deslizante - Window Size) | No |
| **Sobrecarga de encabezado** | 20 bytes mínimos (hasta 60 con opciones) | 8 bytes fijos |
| **Casos de uso** | Web (HTTP/HTTPS), SSH, FTP, BGP, descargas críticas | Voz (VoIP), Video streaming, DNS, DHCP, SNMP |

---

## 5. El Proceso de Enrutamiento IP

Cuando una estación de trabajo quiere comunicarse con otro equipo:
1. Compara su propia IP y máscara con la IP destino mediante una operación lógica **AND**.
2. Si el destino está en su misma subred, utiliza **ARP** para obtener la MAC del host y le envía la trama directamente.
3. Si el destino está en una subred diferente, envía la trama a la dirección MAC de su **Default Gateway (Router)**.
4. El router recibe la trama, verifica el FCS, retira la cabecera Ethernet de capa 2 y examina la IP de destino en su tabla de enrutamiento.
5. El router busca el **Longest Prefix Match** (prefijo más específico), decrementa el campo **TTL (Time to Live)** en 1, genera un nuevo encabezado de capa 2 con la MAC del siguiente salto y transmite el paquete.
