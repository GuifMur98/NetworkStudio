---
title: "Ethernet, cableado y switching"
order: 3
duration: 40
objectives:
  - "Seleccionar el cable UTP o de fibra adecuado según distancia, velocidad y entorno."
  - "Explicar los campos de la trama Ethernet y el papel de la MAC."
  - "Diagnosticar problemas de duplex, velocidad y auto-MDIX en una interfaz."
examTopics: ["1.1", "1.3"]
lab: "lab-01-configuracion-basica"
quiz:
  - q: "¿Qué categoría UTP mínima se requiere para 1 Gbps a 100 metros?"
    options:
      - "Cat 3"
      - "Cat 5e"
      - "Cat 6a"
      - "Cat 7"
    answer: 1
    explain: "Cat 5e soporta 1000BASE-T hasta 100 m. Cat 6 y 6a también, pero 5e es el mínimo estándar."
  - q: "¿Qué tipo de cable se usa históricamente entre un switch y un router?"
    options:
      - "Directo (straight-through)"
      - "Cruzado (crossover)"
      - "Rollover"
      - "Fibra monomodo"
    answer: 1
    explain: "Dispositivos del mismo tipo (switch-switch, router-router) usaban cable cruzado; auto-MDIX hoy lo detecta automáticamente."
  - q: "¿Qué dirección MAC es de broadcast?"
    options:
      - "00:1c:42:00:00:01"
      - "01:00:5e:00:00:01"
      - "FF:FF:FF:FF:FF:FF"
      - "00:00:00:00:00:00"
    answer: 2
    explain: "FF:FF:FF:FF:FF:FF es la dirección de broadcast de capa 2; todos los hosts de la LAN la aceptan."
  - q: "¿Qué indica un aumento de FCS/CRC errors en una interfaz?"
    options:
      - "Un problema de routing"
      - "Un problema físico o de duplex"
      - "Una ACL mal aplicada"
      - "Un VLAN mismatch exclusivamente"
    answer: 1
    explain: "Los errores CRC/FCS suelen indicar cableado defectuoso, interferencia o duplex mismatch."
---

## Ethernet en la actualidad

Ethernet (IEEE 802.3) es el estándar de LAN dominante. Define el formato de trama, el direccionamiento
MAC y las velocidades del medio. En una LAN moderna cada dispositivo tiene un enlace dedicado al
switch y opera en **full duplex**, por lo que no hay colisiones ni necesidad de CSMA/CD.

| Estándar | Velocidad | Medio típico | Distancia |
|---|---|---|---|
| 100BASE-TX | 100 Mbps | UTP Cat 5e | 100 m |
| 1000BASE-T | 1 Gbps | UTP Cat 5e/6 | 100 m |
| 1000BASE-SX | 1 Gbps | Fibra multimodo | 220–550 m |
| 10GBASE-T | 10 Gbps | UTP Cat 6a/7 | 100 m |
| 10GBASE-SR | 10 Gbps | Fibra multimodo | 300–400 m |
| 10GBASE-LR | 10 Gbps | Fibra monomodo | 10 km |

## Cableado de cobre

El par trenzado sin blindaje (**UTP**) usa cuatro pares. Los estándares de pinout son **T568A** y
**T568B**; lo importante es usar el mismo en ambos extremos para un cable directo.

| Categoría | Ancho de banda | Uso habitual |
|---|---|---|
| Cat 5e | 100 MHz | 1 Gbps hasta 100 m |
| Cat 6 | 250 MHz | 1 Gbps / 10 Gbps hasta 55 m |
| Cat 6a | 500 MHz | 10 Gbps hasta 100 m |
| Cat 7 | 600 MHz | 10 Gbps, blindado |
| Cat 8 | 2000 MHz | 25/40 Gbps en data center |

Reglas prácticas:

- **Cable directo**: host a switch, switch a router. Los pines 1-2 y 3-6 transmiten en un extremo y
  reciben en el otro.
- **Cable cruzado**: switch a switch, router a router, host a host. Cruza TX y RX.
- **Auto-MDIX**: casi todos los puertos Gigabit detectan y corrigen el pinout; permite usar cualquier
  cable. Se puede verificar con `show controllers ethernet-controller`.
- **Rollover**: consola, no Ethernet. Pinout invertido de extremo a extremo.

La distancia máxima de UTP es **100 metros** (90 m de cable permanente + 10 m de patch cords).
Para más distancia se usa fibra.

## Fibra óptica

- **Monomodo (SMF)**: núcleo pequeño, láser, largas distancias (kilómetros). Amarilla típicamente.
- **Multimodo (MMF)**: núcleo mayor, LED/VCSEL, distancias cortas (cientos de metros). Naranja o
  aqua.
- Conectores comunes: **LC**, **SC**, **ST**. La fibra es inmune a interferencia electromagnética y
  no conduce electricidad.

## La trama Ethernet

```text
| Preámbulo | MAC destino | MAC origen | Tipo/Long | Datos | FCS |
|   7 bytes |   6 bytes   |  6 bytes   |  2 bytes  | 46-1500 | 4 B |
```

- **MAC destino/origen**: 48 bits. Los primeros 24 bits son el OUI del fabricante.
- **Tipo**: 0x0800 = IPv4, 0x86DD = IPv6, 0x8100 = VLAN tag 802.1Q.
- **FCS**: CRC para detectar errores. Si falla, la trama se descarta.
- **MTU**: 1500 bytes de payload IP por defecto.

Tipos de MAC:

- **Unicast**: el bit menos significativo del primer octeto es 0. Va a una NIC.
- **Broadcast**: FF:FF:FF:FF:FF:FF. Se inunda dentro de la VLAN.
- **Multicast**: primer octeto con bit 1 (por ejemplo 01:00:5e:...). Se entrega a un grupo.

## Cómo aprende y reenvía un switch

1. Recibe una trama y aprende la MAC origen en la tabla, asociada a la VLAN y al puerto.
2. Busca la MAC destino.
3. Si la encuentra, reenvía solo por ese puerto (**forward**).
4. Si no la encuentra, inunda por todos los puertos de la VLAN excepto el de entrada (**unknown
   unicast flooding**).
5. Si el destino está en el mismo puerto de entrada, descarta (**filter**).
6. Los broadcast y multicast se inundan dentro de la VLAN.

Las entradas dinámicas envejecen a los 300 segundos por defecto.

```text
SW1# show interfaces status
Port      Name               Status       Vlan       Duplex  Speed Type
Gi0/1     PC1                connected    10         a-full  a-1000 10/100/1000BaseTX
Gi0/2     Uplink             connected    trunk      a-full  a-1000 10/100/1000BaseTX
Gi0/3                        notconnect   1          auto    auto   10/100/1000BaseTX
```

## Duplex, velocidad y PoE

- **Duplex mismatch**: un extremo full y el otro half. Aparecen colisiones tardías, FCS errors y
  rendimiento bajo. La solución es `duplex auto` en ambos o fijar el mismo valor en ambos.
- **Autonegociación**: intercambia capacidades. Si un extremo está fijo y el otro en auto, el auto
  puede quedar en half duplex. Regla: ambos auto o ambos fijos.
- **PoE**: 802.3af entrega hasta 15.4 W por puerto; 802.3at (PoE+) hasta 30 W; 802.3bt hasta 60/90 W.
  Alimenta APs, cámaras y teléfonos IP.

## Errores comunes

- Usar cable cruzado donde la interfaz no tiene auto-MDIX y perder horas de troubleshooting.
- Fijar velocidad en un extremo y dejar auto en el otro: genera duplex mismatch.
- Confundir la MAC de broadcast con la de un gateway.
- Creer que la fibra multimodo cubre decenas de kilómetros.
- Olvidar que el switch no reenvía tramas entre VLANs sin un router o SVI.

## Checklist antes de avanzar

- [ ] Sé elegir Cat 5e, Cat 6a o fibra según distancia y velocidad.
- [ ] Puedo explicar los campos de la trama Ethernet.
- [ ] Distingo unicast, broadcast y multicast por la MAC.
- [ ] Entiendo flooding, filtering y aging de la tabla MAC.
- [ ] Reconozco síntomas de duplex mismatch y errores CRC.
