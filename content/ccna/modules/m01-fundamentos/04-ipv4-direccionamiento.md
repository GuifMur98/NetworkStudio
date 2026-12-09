---
title: "Direccionamiento IPv4, subnetting y VLSM"
order: 4
duration: 50
objectives:
  - "Convertir entre notación decimal y binaria y calcular máscaras CIDR."
  - "Dividir una red IPv4 en subredes y obtener red, broadcast y rango útil."
  - "Diseñar un plan VLSM sin solapamientos para varias LAN de distinto tamaño."
examTopics: ["1.4", "1.6", "1.7"]
lab: "lab-02-subnetting-y-vlsm"
quiz:
  - q: "¿Cuántos hosts utilizables tiene una subred /27?"
    options:
      - "30"
      - "32"
      - "62"
      - "14"
    answer: 0
    explain: "Un /27 deja 5 bits de host: 2^5 = 32 direcciones, menos red y broadcast = 30 utilizables."
  - q: "¿Cuál es la dirección de red de 192.168.10.130/26?"
    options:
      - "192.168.10.0"
      - "192.168.10.64"
      - "192.168.10.128"
      - "192.168.10.192"
    answer: 2
    explain: "Un /26 avanza de 64 en 64: .0, .64, .128, .192. La .130 cae en la red .128."
  - q: "¿Qué dirección es privada según RFC 1918?"
    options:
      - "172.32.0.1"
      - "172.16.5.10"
      - "192.169.1.1"
      - "11.0.0.1"
    answer: 1
    explain: "El rango privado es 172.16.0.0–172.31.255.255; 172.32.0.1 ya es público."
  - q: "En VLSM, ¿qué subred conviene asignar primero?"
    options:
      - "La de menor cantidad de hosts"
      - "La de mayor cantidad de hosts"
      - "Cualquiera, el orden no importa"
      - "Siempre una /30"
    answer: 1
    explain: "Se asignan primero las subredes más grandes para evitar fragmentar el espacio y facilitar la suma."
---

## La dirección IPv4

Una IPv4 tiene **32 bits**, escritos como cuatro octetos decimales separados por puntos. Cada octeto
va de 0 a 255. La máscara indica cuántos bits identifican la red y cuántos el host.

```text
192.168.10.25/24
11000000.10101000.00001010.00011001   dirección
11111111.11111111.11111111.00000000   máscara /24
-----------------------------------
11000000.10101000.00001010.00000000   red      192.168.10.0
00000000.00000000.00000000.00011001   host     .25
```

Máscaras frecuentes:

| CIDR | Máscara | Bits host | Direcciones | Hosts útiles |
|---|---|---|---|---|
| /24 | 255.255.255.0 | 8 | 256 | 254 |
| /25 | 255.255.255.128 | 7 | 128 | 126 |
| /26 | 255.255.255.192 | 6 | 64 | 62 |
| /27 | 255.255.255.224 | 5 | 32 | 30 |
| /28 | 255.255.255.240 | 4 | 16 | 14 |
| /29 | 255.255.255.248 | 3 | 8 | 6 |
| /30 | 255.255.255.252 | 2 | 4 | 2 |
| /31 | 255.255.255.254 | 1 | 2 | 2 (enlace punto a punto RFC 3021) |
| /32 | 255.255.255.255 | 0 | 1 | 1 (host route) |

## Clases y rangos especiales

| Clase | Primer octeto | Máscara por defecto | Uso |
|---|---|---|---|
| A | 1–126 | /8 | Redes muy grandes |
| B | 128–191 | /16 | Redes medianas |
| C | 192–223 | /24 | Redes pequeñas |
| D | 224–239 | — | Multicast |
| E | 240–255 | — | Experimental |

Rangos que debes memorizar:

- **Privados RFC 1918**: 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16.
- **Loopback**: 127.0.0.0/8.
- **APIPA**: 169.254.0.0/16 (el host no obtuvo DHCP).
- **Link-local**: 169.254.0.0/16.
- **Documentación**: 192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24.
- **Multicast**: 224.0.0.0/4. **Broadcast limitado**: 255.255.255.255.

## Subnetting en cuatro pasos

Ejemplo: dividir **192.168.10.0/24** en cuatro subredes iguales.

1. **Bits a pedir**: necesitas 4 subredes → 2² = 4, pides 2 bits.
2. **Nueva máscara**: /24 + 2 = **/26** (255.255.255.192).
3. **Salto (block size)**: 256 − 192 = **64**.
4. **Listar**:

| Subred | Rango útil | Broadcast |
|---|---|---|
| 192.168.10.0/26 | .1 – .62 | .63 |
| 192.168.10.64/26 | .65 – .126 | .127 |
| 192.168.10.128/26 | .129 – .190 | .191 |
| 192.168.10.192/26 | .193 – .254 | .255 |

Para encontrar la red de una IP: calcula el múltiplo del salto que no supera el octeto relevante.
Para 192.168.10.130/26, el salto es 64 y los múltiplos son 0, 64, 128, 192; la red es .128.

## VLSM

VLSM permite usar máscaras distintas dentro del mismo espacio. Regla de oro: **ordenar de mayor a
menor** y asignar bloques contiguos.

Requisito: 192.168.20.0/24 para tres LAN: 100 hosts, 50 hosts y 20 hosts, más un enlace /30.

| Necesidad | Bits host | Máscara | Bloque | Asignación |
|---|---|---|---|---|
| 100 hosts | 7 (126) | /25 | 128 | 192.168.20.0/25 |
| 50 hosts | 6 (62) | /26 | 64 | 192.168.20.128/26 |
| 20 hosts | 5 (30) | /27 | 32 | 192.168.20.192/27 |
| Enlace | 2 (2) | /30 | 4 | 192.168.20.224/30 |

Sobran 192.168.20.228–255, que se reservan para crecimiento. Si hubieras asignado primero la /27,
la /25 ya no cabría de forma contigua y el diseño se fragmentaría.

## Configuración en Cisco IOS

```text
R1(config)# interface GigabitEthernet0/0
R1(config-if)# ip address 192.168.10.1 255.255.255.192
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# interface GigabitEthernet0/1
R1(config-if)# ip address 192.168.10.65 255.255.255.192
R1(config-if)# no shutdown
```

Verificación:

```text
R1# show ip interface brief
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     192.168.10.1    YES manual up                    up
GigabitEthernet0/1     192.168.10.65   YES manual up                    up
R1# show ip route connected
C    192.168.10.0/26 is directly connected, GigabitEthernet0/0
C    192.168.10.64/26 is directly connected, GigabitEthernet0/1
```

## Sumarización de Rutas (CIDR) y Máscaras Wildcard

Además de dividir redes grandes en subredes pequeñas, un diseño escalable de enrutamiento agrupa múltiples subredes contiguas en una única ruta resumen (**Route Summarization / Supernetting**), reduciendo el tamaño de la tabla RIB y aislando cambios de topología:

```text
Subredes de sucursal a sumarizar en el router de borde:
172.16.16.0/24  -> 172.16.000100|00.0
172.16.17.0/24  -> 172.16.000100|01.0
172.16.18.0/24  -> 172.16.000100|10.0
172.16.19.0/24  -> 172.16.000100|11.0
------------------------------------
Bits idénticos comunes: 8 + 8 + 6 = 22 bits -> Ruta Resumen: 172.16.16.0/22 (255.255.252.0)
```

### Cálculo Rápido de Máscaras Wildcard (ACLs, OSPF y EIGRP)
Mientras una máscara de subred usa bits `1` para fijar la porción de red, una **Wildcard Mask** usa bits **`0` ("debe coincidir exactamente")** y bits **`1` ("ignorar")**. Se obtiene restando la máscara decimal a `255.255.255.255`:

| Prefijo / Máscara | Wildcard Mask | Uso Común en Cisco IOS |
| :--- | :--- | :--- |
| `/24` (`255.255.255.0`) | `0.0.0.255` | `network 192.168.10.0 0.0.0.255 area 0` |
| `/26` (`255.255.255.192`) | `0.0.0.63` | `access-list 10 permit 192.168.10.128 0.0.0.63` |
| `/30` (`255.255.255.252`) | `0.0.0.3` | Enlaces WAN P2P en OSPF / EIGRP |
| `/32` (`255.255.255.255`) | `0.0.0.0` | Coincidencia exacta con un único host (`host`) |

### Verificación de IP y Máscara en Hosts Linux y Windows
En laboratorios GNS3 con nodos Linux (`ip -br -4 addr`, `ip route`) o estaciones Windows (`ipconfig /all`, `route print`), confirma siempre que la puerta de enlace predeterminada pertenece exactamente a la **misma subred IPv4** que la IP asignada al host; si la máscara del host difiere de la del router (por ejemplo `/24` frente a `/25`), las tramas ARP hacia destinos fuera del rango mal calculado jamás alcanzarán el gateway.

## Errores comunes

- Restar 2 al número total de direcciones cuando la pregunta pide “direcciones” y no “hosts útiles”.
- Olvidar que la primera y la última dirección de cada subred no se asignan a hosts.
- Solapar subredes por no alinear los bloques al tamaño de la máscara.
- Usar /24 por costumbre en enlaces punto a punto: desperdicia 252 direcciones.
- Confundir 172.16.0.0/12 con 172.16.0.0/16: el rango privado termina en 172.31.255.255.

## Checklist antes de avanzar

- [ ] Convierto octetos a binario sin calculadora.
- [ ] Calculo red, broadcast y rango útil para cualquier /24–/30.
- [ ] Sé cuántos hosts útiles tiene cada máscara.
- [ ] Diseño un VLSM ordenando de mayor a menor.
- [ ] Reconozco rangos privados, loopback, APIPA y documentación.
