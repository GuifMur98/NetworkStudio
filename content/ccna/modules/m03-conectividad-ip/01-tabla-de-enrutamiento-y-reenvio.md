---
title: "Tabla de enrutamiento y proceso de reenvío de paquetes"
order: 1
duration: 40
objectives:
  - "Comprender la lógica interna de toma de decisiones de un router para el reenvío de paquetes."
  - "Interpretar la tabla de enrutamiento IPv4 e IPv6, prefijos, distancia administrativa y métrica."
  - "Identificar los componentes de una entrada de ruta: origen, red de destino, distancia administrativa, métrica, next-hop y tiempo de antigüedad."
examTopics: ["3.1", "3.2"]
quiz:
  - q: "Si un router tiene dos rutas hacia un mismo destino: una /24 aprendida por OSPF y una /16 estática, ¿cuál utilizará para conmutar un paquete?"
    options:
      - "La ruta /24 por la regla del prefijo más largo (Longest Prefix Match)."
      - "La ruta /16 estática porque tiene menor Distancia Administrativa (1 vs 110)."
      - "Balancea la carga entre ambas de forma equitativa."
      - "Descarta el paquete por inconsistencia de máscara."
    answer: 0
    explain: "El router siempre aplica primero la regla del Longest Prefix Match (coincidencia de prefijo más largo). La Distancia Administrativa solo se evalúa si hay un empate exacto en el prefijo y longitud de máscara entre diferentes orígenes."
  - q: "¿Cuál es la Distancia Administrativa (AD) predeterminada de una ruta OSPF en Cisco IOS?"
    options:
      - "110"
      - "90"
      - "1"
      - "120"
    answer: 0
    explain: "La Distancia Administrativa por defecto de OSPF en Cisco IOS es 110 (EIGRP interno es 90, RIP es 120, estática es 1 y conectada directamente es 0)."
  - q: "¿Qué mecanismo de conmutación de paquetes en Cisco IOS utiliza la tabla FIB (Forwarding Information Base) y la tabla de adyacencia?"
    options:
      - "Cisco Express Forwarding (CEF)"
      - "Fast Switching con caché de flujo"
      - "Process Switching por interrupción de CPU"
      - "Store and Forward Ethernet"
    answer: 0
    explain: "Cisco Express Forwarding (CEF) descarga la tabla de enrutamiento a la FIB y resuelve las direcciones MAC de capa 2 en la tabla de adyacencia para conmutar tramas en hardware sin interrumpir a la CPU principal."
  - q: "¿Qué representa la letra 'C' al inicio de una línea en la salida del comando 'show ip route'?"
    options:
      - "Ruta conectada directamente (Directly Connected)."
      - "Ruta aprendida por Cisco Discovery Protocol."
      - "Ruta de convergencia rápida."
      - "Ruta hacia la nube corporativa."
    answer: 0
    explain: "En Cisco IOS, 'C' indica una red directamente conectada configurada en una interfaz activa, mientras que 'L' (Local) indica la IP específica asignada a dicha interfaz con máscara /32."
---

## Para qué sirve este tema

El router es el dispositivo de capa 3 encargado de interconectar diferentes dominios de difusión y subredes lógicas. Para transportar paquetes desde el origen al destino, el router consulta constantemente su **tabla de enrutamiento (RIB - Routing Information Base)** y utiliza mecanismos de conmutación por hardware como **Cisco Express Forwarding (CEF)**. Dominar cómo el router decide el mejor camino es uno de los pilares evaluados con mayor rigor en el examen Cisco CCNA 200-301.

## Anatomía de la Tabla de Enrutamiento

Al ejecutar `show ip route` en un router Cisco, observamos entradas estructuradas de la siguiente manera:

```text
O    192.168.10.0/24 [110/65] via 10.1.1.2, 00:14:22, GigabitEthernet0/0/1
|           |            |   |         |         |                |
(1)        (2)          (3) (4)       (5)       (6)              (7)
```

1. **Protocolo de Origen**: Código que indica cómo se aprendió la ruta (`C` = Conectada, `S` = Estática, `O` = OSPF, `D` = EIGRP, `B` = BGP).
2. **Red de Destino y Máscara**: Prefijo de red IPv4 o IPv6 que engloba a los hosts de destino.
3. **Distancia Administrativa (AD)**: Valor de confiabilidad del origen de la ruta (menor valor = mayor preferencia). OSPF tiene AD de 110.
4. **Métrica**: Costo acumulado del camino calculado por el protocolo (en OSPF el costo se basa en el ancho de banda).
5. **Next-Hop (Siguiente Salto)**: Dirección IP del router vecino al que se debe enviar el paquete.
6. **Tiempo de Antigüedad**: Tiempo transcurrido desde la última actualización recibida para esta ruta.
7. **Interfaz de Salida**: Interfaz local por la que se expulsará el paquete con el nuevo encabezado de capa 2.

### Tabla de Distancias Administrativas en Cisco IOS

| Origen de la Ruta | Código en tabla | Distancia Administrativa (AD) |
|---|---|---|
| Interfaz Conectada Directamente | `C` | **0** |
| Ruta Local (IP de la propia interfaz) | `L` | **0** |
| Ruta Estática | `S` | **1** |
| EIGRP (Resumen / Summary) | `D` | **5** |
| BGP Externo (eBGP) | `B` | **20** |
| EIGRP Interno | `D` | **90** |
| OSPF | `O` | **110** |
| IS-IS | `i` | **115** |
| RIPv2 | `R` | **120** |
| EIGRP Externo | `D EX` | **170** |
| BGP Interno (iBGP) | `B` | **200** |
| Inalcanzable / Desconocido | - | **255** (no se instala en tabla) |

## El Algoritmo de Decisión de Reenvío

Cuando llega un paquete IP a una interfaz del router:

1. **Longest Prefix Match (Coincidencia de prefijo más largo)**:
   El router compara la IP de destino con todas las entradas de la tabla. La ruta con la máscara de subred más específica (mayor número de bits en 1) **siempre gana**, sin importar la Distancia Administrativa.
   - *Ejemplo*: Destino `172.16.1.50`.
     - Ruta A: `172.16.0.0/16` (Estática, AD=1)
     - Ruta B: `172.16.1.0/24` (OSPF, AD=110)
     - Ruta C: `172.16.1.32/28` (RIP, AD=120)
     - **Gana Ruta C** porque `/28` es el prefijo más largo que contiene a `172.16.1.50`.

2. **Distancia Administrativa (AD)**:
   Solo se utiliza si dos protocolos de enrutamiento diferentes ofrecen exactamente el **mismo prefijo y la misma longitud de máscara** (por ejemplo, OSPF ofrece `192.168.1.0/24` y una ruta estática ofrece `192.168.1.0/24`). El router instala en la RIB únicamente la ruta con menor AD.

3. **Métrica**:
   Si un mismo protocolo de enrutamiento conoce múltiples caminos hacia el mismo prefijo, evalúa la métrica. Si las métricas son idénticas, se realiza balanceo de carga de igual costo (**ECMP - Equal-Cost Multi-Path**).

## Mecanismos de Conmutación de Paquetes en Cisco IOS

```text
[ Paquete IP Entrante ]
         |
         v
[ Cisco Express Forwarding (CEF) ]
  ├── FIB (Forwarding Information Base): Búsqueda rápida de prefijo IP optimizada en memoria
  └── Adjacency Table: Almacena cabeceras de capa 2 preensambladas (MAC destino, VLAN ID)
         |
         v
[ Reescritura L2 y Transmisión Inmediata por Interfaz de Salida ]
```

- **Process Switching**: El procesador central (CPU) interrumpe su ejecución para analizar cada paquete, consultar la tabla de rutas y emitir peticiones ARP. Es extremadamente lento.
- **Fast Switching**: El primer paquete pasa por la CPU y crea una entrada en la caché de flujo; los paquetes subsecuentes se conmutan por caché.
- **Cisco Express Forwarding (CEF)**: Es el estándar moderno en equipos Cisco. Separa el plano de control del plano de datos mediante dos estructuras precomputadas:
  - **FIB (Forwarding Information Base)**: Espejo de la tabla de rutas optimizado para búsquedas en hardware (árbol binario m-trie).
  - **Tabla de Adyacencias**: Contiene la información de capa 2 preensamblada (dirección MAC de destino del siguiente salto y encabezado de enlace) evitando demoras de resolución ARP paquete por paquete.

## Comandos de Verificación Clave

```cisco
Router# show ip route
Router# show ip route 192.168.10.0
Router# show ip cef 192.168.10.5
Router# show adjacency detail
Router# show ipv6 route
```

## Errores comunes

- **Confundir Longest Prefix Match con Distancia Administrativa**: Pensar que una ruta estática `/16` le gana a una ruta OSPF `/24` porque la ruta estática tiene AD=1. La regla de oro es: primero se evalúa la longitud del prefijo; solo en caso de empate exacto de prefijo se revisa la AD.
- **Olvidar que 'L' representa la IP local**: En IOS 15.x+, la tabla incluye rutas `L` con máscara `/32` para las IPs de las interfaces locales del router. Esto optimiza el procesamiento del tráfico dirigido al propio equipo.

## Checklist antes de avanzar

- [ ] Identifico todos los campos de una línea de `show ip route`.
- [ ] Conozco las Distancias Administrativas de Conectada (0), Estática (1), EIGRP (90), OSPF (110) y RIP (120).
- [ ] Puedo aplicar el principio de Longest Prefix Match ante cualquier combinación de rutas.
- [ ] Entiendo cómo CEF utiliza la FIB y la tabla de adyacencias para acelerar el reenvío.
