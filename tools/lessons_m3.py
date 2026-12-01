# -*- coding: utf-8 -*-
"""
Lecciones del Módulo 3: Conectividad IP (Enrutamiento)
6 lecciones completas con teoría profunda, tablas de comandos Cisco IOS, errores y quizzes.
"""

LESSONS_M3 = [
    {
        "filename": "01-tabla-de-enrutamiento-y-reenvio.md",
        "content": """---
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
"""
    },
    {
        "filename": "02-rutas-estaticas-y-por-defecto.md",
        "content": """---
title: "Rutas estáticas, ruta por defecto y rutas flotantes"
order: 2
duration: 45
objectives:
  - "Configurar rutas estáticas estándar, rutas estáticas recursivas, completamente especificadas y directas."
  - "Implementar la ruta por defecto IPv4 (0.0.0.0/0) e IPv6 (::/0) para salida a Internet o enlace ascendente."
  - "Diseñar rutas estáticas flotantes modificando la distancia administrativa para redundancia automática."
examTopics: ["3.1", "3.2", "3.3"]
lab: "lab-09-rutas-estaticas"
quiz:
  - q: "¿Cuál es la sintaxis correcta en Cisco IOS para configurar una ruta por defecto hacia la IP 203.0.113.1?"
    options:
      - "ip route 0.0.0.0 0.0.0.0 203.0.113.1"
      - "ip default-gateway 203.0.113.1"
      - "route default 0.0.0.0/0 203.0.113.1"
      - "ip route any any 203.0.113.1"
    answer: 0
    explain: "En Cisco IOS, la ruta por defecto se define con 'ip route 0.0.0.0 0.0.0.0 <next-hop|interfaz>'."
  - q: "¿Qué es una ruta estática flotante (Floating Static Route)?"
    options:
      - "Una ruta estática configurada con una distancia administrativa superior a la de la ruta principal para actuar como respaldo."
      - "Una ruta que cambia aleatoriamente su dirección IP de siguiente salto."
      - "Una ruta que solo funciona cuando se utiliza Wi-Fi."
      - "Una ruta que redistribuye tráfico multicast en interfaces virtuales."
    answer: 0
    explain: "Una ruta estática flotante tiene una AD mayor (por ejemplo, 120 o 200) que el protocolo primario (por ejemplo, OSPF con AD 110). Permanece inactiva en la tabla hasta que la ruta primaria falla."
  - q: "¿Qué problema puede ocurrir si se configura una ruta estática apuntando únicamente a una interfaz de salida Ethernet (Broadcast Multiaccess) sin indicar la IP del siguiente salto?"
    options:
      - "El router genera tormentas de peticiones ARP por cada IP de destino, agotando la memoria de la tabla ARP del equipo (Proxy ARP)."
      - "El router deshabilita automáticamente la interfaz Ethernet por seguridad."
      - "El protocolo STP bloquea el puerto de forma indefinida."
      - "No hay ningún problema, es la configuración recomendada por Cisco."
    answer: 0
    explain: "En interfaces multiacceso Ethernet, apuntar solo a la interfaz obliga al router a enviar una petición ARP para cada dirección IP destino individual que transite por esa ruta, confiando en Proxy ARP del vecino y saturando la tabla ARP."
  - q: "¿Cuál es el comando equivalente a 'ip route 0.0.0.0 0.0.0.0 2001:db8:1::1' en IPv6?"
    options:
      - "ipv6 route ::/0 2001:db8:1::1"
      - "ipv6 default-route 2001:db8:1::1"
      - "ip route6 any 2001:db8:1::1"
      - "ipv6 route 0.0.0.0/0 2001:db8:1::1"
    answer: 0
    explain: "La ruta por defecto en IPv6 se especifica con la notación de prefijo ::/0 mediante 'ipv6 route ::/0 <next-hop>'."
---

## Para qué sirve este tema

Las **rutas estáticas** son entradas introducidas manualmente por el administrador en la tabla de enrutamiento. A diferencia de los protocolos de enrutamiento dinámico, las rutas estáticas no consumen ancho de banda en la red ni ciclos de CPU en el router calculando algoritmos. Se utilizan ampliamente en redes pequeñas, en conexiones de enlace stub hacia proveedores de Internet (ISP) mediante la **ruta por defecto**, y como mecanismos de respaldo ante caídas de enlaces primarios con **rutas flotantes**.

## Tipos de Rutas Estáticas en Cisco IOS

```cisco
! 1. Ruta Estática Recursiva (especifica la IP del siguiente salto)
Router(config)# ip route 192.168.20.0 255.255.255.0 10.1.1.2

! 2. Ruta Directamente Conectada (especifica solo la interfaz de salida)
! ¡Cuidado! Usar solo en enlaces punto a punto (Serial o GRE)
Router(config)# ip route 192.168.20.0 255.255.255.0 Serial0/1/0

! 3. Ruta Completamente Especificada (interfaz local + IP de siguiente salto)
! Recomendada en enlaces Ethernet compartidos
Router(config)# ip route 192.168.20.0 255.255.255.0 GigabitEthernet0/0/0 10.1.1.2
```

### Explicación de la recursión:
En la opción 1 (recursiva), el router debe hacer una primera consulta para encontrar la ruta hacia `192.168.20.0/24`, la cual le dice que vaya a `10.1.1.2`. Luego, debe hacer una segunda consulta para saber por qué interfaz local alcanza a `10.1.1.2`. Con CEF habilitado, esta doble consulta se resuelve una sola vez al programar la FIB.

## Ruta por Defecto (Gateway of Last Resort)

La **ruta por defecto** (Quad-Zero en IPv4) coincide con cualquier dirección IP de destino si no existe una entrada más específica en la tabla de rutas. Es fundamental para enviar tráfico hacia Internet.

```cisco
! IPv4: 0.0.0.0 con máscara 0.0.0.0
Router(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1

! IPv6: Prefijo ::/0
Router(config)# ipv6 unicast-routing
Router(config)# ipv6 route ::/0 2001:db8:acad:1::1
```

Verificación en la tabla:
```text
Router# show ip route
Gateway of last resort is 203.0.113.1 to network 0.0.0.0
S*    0.0.0.0/0 [1/0] via 203.0.113.1
```
El asterisco (`*`) indica que la ruta es candidata a ser el Gateway de Último Recurso.

## Rutas Estáticas Flotantes (Floating Static Routes)

Una ruta flotante es una ruta estática configurada con una **Distancia Administrativa personalizada mayor** que la del protocolo principal que opera en el enlace primario. Mientras el enlace primario esté operativo, la ruta estática permanece invisible en la RIB. Si el enlace principal cae, el router instala automáticamente la ruta flotante.

```text
               +---- Enlace Primario (Fibra 1 Gbps / OSPF AD 110) ----+
[ Router Sede ]                                                        [ Router Central ]
               +---- Enlace Secundario (4G/LTE / Estática Flotante AD 150) +
```

### Configuración de la Ruta Flotante:
```cisco
! Ruta primaria aprendida por OSPF (AD = 110)
! Configuramos la ruta de respaldo estática con AD = 150
Router(config)# ip route 10.0.0.0 255.0.0.0 198.51.100.2 150
```

Si el proceso OSPF pierde la adyacencia o cae la interfaz de fibra, la ruta de 10.0.0.0/8 desaparece de la tabla OSPF, y en ese milisegundo el router promueve la ruta estática con AD 150 a la tabla de enrutamiento activa.

## Verificación de Rutas Estáticas

```cisco
Router# show ip route static
Router# show ip route 0.0.0.0
Router# ping 192.168.20.1 source GigabitEthernet0/0/1
```

## Errores comunes

- **Apuntar una ruta a una interfaz Ethernet sin IP de siguiente salto**: Como GigabitEthernet es un medio multiacceso de difusión, el router asume que todos los hosts de la subred destino están conectados físicamente a ese cable y envía paquetes de sondeo ARP masivos (Proxy ARP), lo que degrada el rendimiento.
- **Olvidar habilitar 'ipv6 unicast-routing'**: En routers Cisco, el enrutamiento IPv6 está deshabilitado por defecto. Si no se ejecuta este comando global, los comandos `ipv6 route` no surten efecto y el equipo actúa como un host final IPv6.

## Checklist antes de avanzar

- [ ] Sé cómo configurar una ruta estática recursiva y una completamente especificada.
- [ ] Entiendo el funcionamiento de la ruta por defecto `0.0.0.0 0.0.0.0` y `::/0`.
- [ ] Puedo diseñar y probar una ruta estática flotante con AD superior a OSPF o EIGRP.
- [ ] Sé interpretar la bandera `S*` en la tabla de enrutamiento.
"""
    },
    {
        "filename": "03-ospfv2-area-unica.md",
        "content": """---
title: "OSPFv2 de área única (Single-Area OSPF)"
order: 3
duration: 50
objectives:
  - "Comprender la operación del protocolo Link-State OSPFv2, algoritmo Dijkstra (SPF) y estados de adyacencia."
  - "Configurar OSPFv2 monoárea (Área 0 Backbone) mediante el comando network y directamente en interfaces."
  - "Analizar el proceso de elección de DR/BDR en redes multiacceso y calcular el costo métrico según el ancho de banda."
examTopics: ["3.4", "3.4.a", "3.4.b", "3.4.c"]
lab: "lab-11-ospf-area-unica"
quiz:
  - q: "¿Cuál es el criterio de desempate para elegir el Router ID (RID) en OSPF si no se configuró explícitamente con el comando 'router-id'?"
    options:
      - "La dirección IPv4 más alta entre las interfaces loopback activas."
      - "La dirección IPv4 más baja configurada en cualquier interfaz física."
      - "La dirección MAC más alta de la placa base."
      - "El número de serie del chasis del equipo."
    answer: 0
    explain: "El orden de selección del RID es: 1) Comando 'router-id' explícito, 2) La IP más alta de una interfaz loopback activa, 3) La IP más alta de una interfaz física activa."
  - q: "¿Cuáles son las direcciones IP multicast utilizadas por OSPFv2?"
    options:
      - "224.0.0.5 (All OSPF Routers) y 224.0.0.6 (All DR Routers)"
      - "224.0.0.9 y 224.0.0.10"
      - "224.0.0.1 y 224.0.0.2"
      - "239.255.255.250 y 224.0.1.1"
    answer: 0
    explain: "OSPFv2 utiliza 224.0.0.5 para comunicarse con todos los routers OSPF y 224.0.0.6 para que los routers DROther envíen LSUs hacia el DR y BDR."
  - q: "¿En qué estado de adyacencia OSPF los routers intercambian paquetes DBD (Database Description) para comparar sus bases de datos?"
    options:
      - "Exchange"
      - "Init"
      - "2-Way"
      - "Loading"
    answer: 0
    explain: "En el estado Exchange, los routers intercambian resúmenes DBD de sus LSDBs para determinar qué LSAs les hacen falta pedir en el estado Loading."
  - q: "¿Cuál es la fórmula predeterminada del costo OSPF en Cisco IOS?"
    options:
      - "Costo = Reference Bandwidth (100 Mbps) / Ancho de banda de la interfaz"
      - "Costo = Ancho de banda + Retardo de la interfaz"
      - "Costo = Conteo de saltos hacia el destino"
      - "Costo = Tasa de errores acumulada / MTU"
    answer: 0
    explain: "Por defecto, OSPF calcula el costo como 100,000,000 / ancho de banda en bps. Esto hace que tanto FastEthernet (100M) como GigabitEthernet (1G) tengan costo 1 a menos que se ajuste el auto-cost reference-bandwidth."
---

## Para qué sirve este tema

**OSPF (Open Shortest Path First)** es el protocolo de enrutamiento de estado de enlace (Link-State) estándar más extendido en el mundo corporativo. A diferencia de protocolos de vector distancia como RIP, en OSPF cada router crea un mapa topológico tridimensional completo de la red (**LSDB - Link-State Database**) y ejecuta de forma autónoma el **algoritmo de Dijkstra (Shortest Path First - SPF)** para calcular el camino de menor costo hacia cada red de destino.

## Conceptos Fundamentales de OSPFv2

```text
[ Paquete Hello ] ---> Descubre vecinos y verifica parámetros (Hello/Dead timers, Área, Máscara, MTU, Autenticación)
[ Estado 2-Way ]  ---> Vecindad establecida. En redes multiacceso, se eligen DR y BDR.
[ ExStart / Exchange ] ---> Determinación de Master/Slave e intercambio de paquetes DBD (Database Description).
[ Loading ]       ---> Solicitud de información detallada (LSR - Link State Request / LSU - Link State Update).
[ Full ]          ---> Adyacencia completa. Las bases de datos LSDB están sincronizadas al 100%.
```

### Estados de Vecindad OSPF:
1. **Down**: Ningún paquete Hello recibido del vecino.
2. **Init**: Paquete Hello recibido, pero el Router ID local no figura en la lista de vecinos vistos.
3. **2-Way**: Comunicación bidireccional confirmada (el RID local está en el Hello del vecino). Aquí se elige DR y BDR si el medio es multiacceso (Ethernet).
4. **ExStart**: Deciden qué router será Maestro y cuál Esclavo para coordinar la secuencia de DBDs.
5. **Exchange**: Los routers intercambian DBDs con resúmenes de sus enlaces.
6. **Loading**: Los routers envían **LSR (Link-State Request)** pidiendo los detalles de los enlaces faltantes y reciben **LSU (Link-State Update)** con los LSAs correspondientes.
7. **Full**: Adyacencia plenamente establecida. Las bases de datos LSDB son idénticas en toda el área.

## El Router ID (RID)

El RID es un identificador único de 32 bits con formato de dirección IP que identifica al router dentro del dominio de enrutamiento OSPF.

```cisco
! Configuración explícita recomendada (Buena práctica):
Router(config)# router ospf 1
Router(config-router)# router-id 1.1.1.1
```

Si no se configura manualmente:
1. Toma la dirección IPv4 más alta configurada en una interfaz `loopback` activa.
2. Si no hay loopbacks, toma la dirección IPv4 más alta entre todas sus interfaces físicas activas (`up/up`).

## Elección de DR (Designated Router) y BDR (Backup Designated Router)

En redes Ethernet (Broadcast Multiaccess), si cada router formara una adyacencia `Full` con todos los demás, el número de adyacencias crecería exponencialmente según la fórmula $N(N-1)/2$. Con 10 routers habría 45 adyacencias, generando tormentas de tráfico de control.

Para optimizar esto, se eligen un **DR** y un **BDR**:
- Todos los routers normales (**DROther**) solo establecen adyacencia `Full` con el DR y el BDR.
- Entre dos routers DROther el estado se queda permanentemente en **`2-Way/DROTHER`**, lo cual es **completamente normal**.
- **Criterio de Elección**:
  1. La **prioridad OSPF** más alta en la interfaz (`ip ospf priority <0-255>`, por defecto 1). Si la prioridad es 0, el router nunca será DR ni BDR.
  2. En caso de empate de prioridad, gana el **Router ID más alto**.
  3. La elección no es apropiativa (*non-preemptive*): si se agrega un nuevo router con mayor RID o prioridad, no derrocará al DR actual hasta que este se reinicie o caiga el proceso OSPF.

```text
[ DROther 1 ] \
[ DROther 2 ] ---> Envían LSUs a 224.0.0.6 ---> [ DR ] y [ BDR ]
[ DROther 3 ] /                                    |
                                              Reenvía LSUs a todos a 224.0.0.5
```

## Configuración de OSPFv2 de Área Única

### Método Moderno (Recomendado - directamente bajo la interfaz):
```cisco
Router(config)# router ospf 10
Router(config-router)# router-id 1.1.1.1
Router(config-router)# auto-cost reference-bandwidth 1000
Router(config-router)# passive-interface GigabitEthernet0/0/0

Router(config)# interface GigabitEthernet0/0/1
Router(config-if)# ip ospf 10 area 0
```

### Interfaces Pasivas (`passive-interface`):
Una interfaz pasiva incluye la subred de dicha interfaz en las publicaciones LSA de OSPF, pero **no transmite ni recibe paquetes Hello OSPF por ese puerto**. Debe configurarse en todas las interfaces LAN donde solo hay PCs o servidores conectados, evitando riesgos de seguridad y consumo innecesario de CPU.

## Ajuste del Ancho de Banda de Referencia (Reference Bandwidth)

La fórmula de métrica de Cisco es $\text{Costo} = \frac{\text{Reference-BW}}{\text{Interface-BW}}$.
El valor por defecto de Reference-BW es 100 Mbps ($10^8$ bps).
- Enlace 10 Mbps = Costo 10
- Enlace 100 Mbps (FastEthernet) = Costo 1
- Enlace 1000 Mbps (GigabitEthernet) = Costo 1 (¡Tratado igual que FastEthernet!)
- Enlace 10 Gbps (TenGigabit) = Costo 1

Para corregir esto en redes Gigabit y 10G modernas:
```cisco
Router(config-router)# auto-cost reference-bandwidth 10000
% NOTE: This command should be used on all routers in the OSPF domain!
```

## Comandos de Verificación Clave

```cisco
Router# show ip ospf neighbor
Router# show ip ospf interface brief
Router# show ip ospf interface GigabitEthernet0/0/1
Router# show ip route ospf
Router# show ip ospf database
```

## Errores comunes

- **Timers Hello y Dead discordantes**: Si los temporizadores no coinciden en ambos extremos (por defecto Hello 10s, Dead 40s en Ethernet), los routers nunca alcanzarán el estado `2-Way`.
- **Área incorrecta o máscara discordante**: Si un extremo está en Área 0 y el otro en Área 1, o si las máscaras de red no coinciden en un medio broadcast, la adyacencia fallará.
- **MTU mismatch**: Si el MTU de las interfaces difiere en ambos lados del enlace, la adyacencia se quedará atascada en el estado **`ExStart/Exchange`**.

## Checklist antes de avanzar

- [ ] Comprendo los 7 estados de adyacencia de OSPF.
- [ ] Sé cómo se calcula el RID y cómo forzarlo manualmente.
- [ ] Entiendo el rol del DR/BDR y por qué el estado `2-Way/DROTHER` entre dos DROthers es correcto.
- [ ] Conozco las direcciones multicast 224.0.0.5 y 224.0.0.6.
- [ ] Sé para qué sirve el comando `passive-interface` y `auto-cost reference-bandwidth`.
"""
    },
    {
        "filename": "04-ospfv2-multiarea.md",
        "content": """---
title: "OSPFv2 multiárea y diseño jerárquico"
order: 4
duration: 45
objectives:
  - "Explicar los beneficios de dividir un dominio OSPF en múltiples áreas mediante el Backbone (Área 0)."
  - "Identificar los tipos de routers OSPF: Internal Router, ABR (Area Border Router) y ASBR (Autonomous System Boundary Router)."
  - "Reconocer los tipos de LSAs principales (LSA 1, 2, 3, 4 y 5) y las rutas inter-área (O IA) en la tabla de enrutamiento."
examTopics: ["3.4", "3.4.d"]
lab: "lab-12-ospf-multiarea"
quiz:
  - q: "¿Cuál es la función principal de un router ABR (Area Border Router) en OSPF?"
    options:
      - "Conectar una o más áreas estándar al área de Backbone (Área 0) y regenerar LSAs tipo 3 para cruzar entre áreas."
      - "Conectar el sistema autónomo OSPF con otros protocolos externos como BGP o EIGRP."
      - "Asignar direcciones IP dinámicas a los hosts de la LAN."
      - "Generar certificados digitales para cifrar las transmisiones."
    answer: 0
    explain: "Un ABR tiene interfaces en al menos dos áreas distintas, una de las cuales debe ser obligatoriamente el Área 0, y convierte los LSAs de router (Tipo 1) en LSAs de resumen de red (Tipo 3) para las demás áreas."
  - q: "¿Cómo se identifican en la tabla de enrutamiento las rutas aprendidas desde otra área OSPF?"
    options:
      - "O IA (OSPF Inter-Area)"
      - "O E1 / O E2"
      - "D EX"
      - "i L2"
    answer: 0
    explain: "Las rutas provenientes de otra área dentro del mismo dominio OSPF se marcan con el código 'O IA' (Inter-Area)."
  - q: "¿Qué tipo de LSA genera un router ASBR para inyectar rutas redistribuidas desde un origen externo hacia OSPF?"
    options:
      - "LSA Tipo 5 (AS External LSA)"
      - "LSA Tipo 1 (Router LSA)"
      - "LSA Tipo 2 (Network LSA)"
      - "LSA Tipo 3 (Summary LSA)"
    answer: 0
    explain: "Los LSAs Tipo 5 son generados exclusivamente por los ASBRs para difundir rutas externas redistribuidas hacia todas las áreas normales de OSPF."
  - q: "¿Cuál es la principal ventaja de implementar un diseño OSPF multiárea frente a un diseño de área única gigante?"
    options:
      - "Reduce el tamaño de la base de datos LSDB en cada router y aísla la recalculación del algoritmo SPF ante caídas de enlaces locales."
      - "Permite que los switches de capa 2 funcionen sin direcciones IP."
      - "Duplica el ancho de banda físico de los cables de fibra óptica."
      - "Elimina la necesidad de utilizar direcciones IP de gateway en los clientes."
    answer: 0
    explain: "Al segmentar en áreas, las caídas de enlaces dentro de un área no provocan el recálculo completo de SPF en los routers de las otras áreas, reduciendo drásticamente el consumo de memoria y CPU."
---

## Para qué sirve este tema

En redes empresariales de gran envergadura (con decenas o cientos de routers), un diseño OSPF de área única provoca que la base de datos topológica (**LSDB**) sea masiva. Cada vez que una interfaz fluctúa (*flapping*), todos los routers de la red se ven forzados a recalcular el algoritmo SPF completo. 

El diseño **OSPF multiárea** resuelve esto dividiendo la red jerárquicamente: el **Área 0 (Backbone)** actúa como el núcleo central de interconexión, y las áreas estándar conectadas a ella contienen únicamente la topología detallada de su propio segmento, aislando las fallas y permitiendo la sumarización de rutas en los bordes.

## Jerarquía de Áreas y Regla del Backbone

```text
       [ Área 1: Sucursal Norte ]
                 \
                  +---> [ ABR 1 ]
                           |
               [ Área 0: Backbone Core ] <====== Todas las áreas deben conectarse aquí
                           |
                  +---> [ ABR 2 ]
                 /
       [ Área 2: Data Center ]
                 \
               [ ASBR ] ----> Conexión Externa (Internet / BGP)
```

**Regla de oro de OSPF**: Toda área no-backbone (Área 1, Área 2, Área 100...) debe tener una conexión física o lógica directa con el **Área 0**. El tráfico inter-área siempre debe atravesar el Área 0 para prevenir bucles de enrutamiento.

## Roles de Routers en OSPF Multiárea

| Rol de Router | Acrónimo | Descripción |
|---|---|---|
| **Internal Router** | IR | Todas sus interfaces pertenecen a la misma área OSPF (ej. todas en Área 1). |
| **Backbone Router** | BR | Tiene al menos una interfaz activa en el **Área 0**. |
| **Area Border Router** | **ABR** | Tiene interfaces en el Área 0 y en una o más áreas estándar. Mantiene una LSDB separada para cada área a la que pertenece. |
| **Autonomous System Boundary Router** | **ASBR** | Router que redistribuye rutas provenientes de fuentes externas (otro protocolo como EIGRP, BGP o una ruta estática hacia Internet). |

## Tipos de LSAs Principales

| Tipo de LSA | Nombre en Cisco IOS | Generado por | Qué contiene |
|---|---|---|---|
| **LSA 1** | Router LSA | Todos los routers | Lista de enlaces locales, IPs y costos del propio router. No sale de su área de origen. |
| **LSA 2** | Network LSA | DR de la red multiacceso | Lista de todos los routers vecinos conectados al mismo segmento multiacceso Ethernet. No sale del área. |
| **LSA 3** | Summary LSA (Network) | **ABR** | Describe redes aprendidas en un área y las publica hacia las demás áreas (origen de rutas `O IA`). |
| **LSA 4** | Summary LSA (ASBR) | **ABR** | Informa a las otras áreas cómo llegar al router ASBR. |
| **LSA 5** | AS External LSA | **ASBR** | Describe rutas externas redistribuidas hacia OSPF (origen de rutas `O E1` y `O E2`). |

## Configuración de un Router ABR

En un router ABR (por ejemplo, con interfaz hacia el Core en Área 0 y otra hacia la LAN en Área 1):

```cisco
Router(config)# router ospf 1
Router(config-router)# router-id 2.2.2.2

Router(config)# interface GigabitEthernet0/0/0
Router(config-if)# ip address 10.0.0.1 255.255.255.252
Router(config-if)# ip ospf 1 area 0

Router(config)# interface GigabitEthernet0/0/1
Router(config-if)# ip address 192.168.10.1 255.255.255.0
Router(config-if)# ip ospf 1 area 1
```

### Sumarización de Rutas Inter-Área en el ABR
Para reducir drásticamente la cantidad de LSAs Tipo 3 inyectados en el Backbone:
```cisco
Router(config-router)# area 1 range 192.168.0.0 255.255.248.0
```

## Verificación de Rutas Inter-Área

```cisco
Router# show ip route ospf
O IA  192.168.20.0/24 [110/3] via 10.0.0.2, 01:12:00, GigabitEthernet0/0/0
O     192.168.10.0/24 [110/2] via 10.0.0.1, 01:15:33, GigabitEthernet0/0/1

Router# show ip ospf database
```

## Errores comunes

- **Desconectar un área del Área 0**: Si se configura el Área 2 conectada al Área 1 sin enlace al Área 0, OSPF no propagará las rutas entre ellas por defecto (a menos que se configure un túnel de emergencia denominado *Virtual-Link*).
- **Sumarizar en un router interno (Internal Router)**: La sumarización de rutas de red en OSPF solo puede realizarse en las fronteras: en los **ABRs** (mediante `area <x> range`) o en los **ASBRs** (mediante `summary-address`). Intentar sumarizar en un router interno no tiene ningún efecto.

## Checklist antes de avanzar

- [ ] Entiendo la función del Área 0 y por qué el diseño jerárquico aísla fallas.
- [ ] Reconozco qué es un router ABR y qué es un router ASBR.
- [ ] Sé qué son los LSAs 1, 2, 3 y 5 y cómo originan las rutas `O`, `O IA` y `O E2`.
- [ ] Sé configurar un ABR asignando distintas áreas en interfaces específicas.
"""
    },
    {
        "filename": "05-ospfv3-para-ipv6.md",
        "content": """---
title: "OSPFv3: Enrutamiento dinámico para IPv6"
order: 5
duration: 40
objectives:
  - "Comprender las diferencias fundamentales entre OSPFv2 (IPv4) y OSPFv3 (IPv6 / Familias de Direcciones)."
  - "Configurar OSPFv3 nativo para IPv6 en routers Cisco utilizando direcciones Link-Local para el establecimiento de adyacencias."
  - "Verificar tablas de vecinos y rutas IPv6 con los comandos show ipv6 ospf."
examTopics: ["3.4", "3.4.e"]
lab: "lab-13-ospfv3-ipv6"
quiz:
  - q: "¿Qué tipo de dirección IPv6 utiliza OSPFv3 como siguiente salto (Next-Hop) para el intercambio de paquetes de enrutamiento entre vecinos?"
    options:
      - "La dirección IPv6 Link-Local (fe80::/10) de la interfaz del vecino."
      - "La dirección IPv6 Global Unicast (2000::/3)."
      - "La dirección Unique Local (fc00::/7)."
      - "La dirección Anycast del router vecino."
    answer: 0
    explain: "OSPFv3 utiliza exclusivamente las direcciones Link-Local (iniciadas en fe80::) para descubrir vecinos y establecer adyacencias en el enlace local."
  - q: "¿Cómo se define el Router ID (RID) en OSPFv3?"
    options:
      - "Sigue siendo un número de 32 bits con formato idéntico a una dirección IPv4."
      - "Es una dirección IPv6 completa de 128 bits."
      - "Es el valor hexadecimal del identificador EUI-64."
      - "Es un texto alfanumérico asignado por DNS."
    answer: 0
    explain: "A pesar de transportar tráfico IPv6, OSPFv3 mantiene un Router ID de 32 bits idéntico en formato a una dirección IPv4 (por ejemplo, 1.1.1.1)."
  - q: "¿Cuáles son las direcciones IPv6 multicast reservadas para OSPFv3?"
    options:
      - "FF02::5 (All OSPF Routers) y FF02::6 (All DR/BDR Routers)"
      - "FF02::1 y FF02::2"
      - "FF02::9 y FF02::A"
      - "FF05::1:3"
    answer: 0
    explain: "OSPFv3 utiliza FF02::5 (equivalente a 224.0.0.5) y FF02::6 (equivalente a 224.0.0.6) con ámbito de enlace (Link-Local scope)."
  - q: "¿Dónde se habilita principalmente el proceso OSPFv3 en la configuración de Cisco IOS?"
    options:
      - "Directamente a nivel de interfaz mediante 'ospfv3 <process-id> ipv6 area <area-id>'."
      - "Mediante comandos 'network' con wildcard masks en el modo de configuración global."
      - "Dentro de la configuración de DNS del router."
      - "En el archivo vlan.dat de la memoria flash."
    answer: 0
    explain: "En OSPFv3 no existe el comando 'network' con wildcard mask; el protocolo se habilita directamente dentro del modo de configuración de cada interfaz."
---

## Para qué sirve este tema

A medida que las redes adoptan el protocolo **IPv6**, el enrutamiento dinámico requiere una evolución correspondiente. **OSPFv3 (RFC 5340)** es la adaptación de OSPF para soportar IPv6. Aunque conserva los conceptos centrales de OSPFv2 (algoritmo SPF de Dijkstra, métrica de costo, DR/BDR y estados de adyacencia), OSPFv3 separa la arquitectura de red de los direccionamientos IP y utiliza de manera intensiva las direcciones **Link-Local** para toda la comunicación entre routers.

## Diferencias Clave entre OSPFv2 y OSPFv3

| Característica | OSPFv2 (IPv4) | OSPFv3 (IPv6) |
|---|---|---|
| **Protocolo enrutado** | Exclusivamente IPv4 | IPv6 (y con Address Families también IPv4) |
| **Siguiente Salto (Next-Hop)** | Dirección IPv4 del vecino | Dirección **Link-Local (`fe80::/10`)** del vecino |
| **Direcciones Multicast** | 224.0.0.5 y 224.0.0.6 | **`FF02::5`** y **`FF02::6`** |
| **Formato del Router ID** | 32 bits (ej. `1.1.1.1`) | **32 bits (ej. `1.1.1.1`)** (¡Sigue siendo de 32 bits!) |
| **Habilitación en el equipo** | Comando `network` o en interfaz | **Directamente en la interfaz** |
| **Independencia de subred** | Requiere IPs en la misma subred | Los enlaces pueden operar sin Global Unicast compartida |
| **Autenticación** | Campos en cabecera OSPF (MD5/SHA) | Utiliza **IPsec nativo** del encabezado de extensión IPv6 |

## Configuración de OSPFv3 en Cisco IOS

### 1. Activar enrutamiento IPv6 globalmente:
```cisco
Router(config)# ipv6 unicast-routing
```

### 2. Crear el proceso OSPFv3 y asignar el Router ID:
Dado que un router que solo ejecuta IPv6 podría no tener ninguna dirección IPv4 configurada, **es obligatorio** definir el `router-id` de 32 bits de forma manual; de lo contrario el proceso OSPFv3 no iniciará.

```cisco
Router(config)# router ospfv3 1
Router(config-router)# router-id 1.1.1.1
Router(config-router)# exit
```

### 3. Habilitar OSPFv3 en las interfaces:
```cisco
Router(config)# interface GigabitEthernet0/0/0
Router(config-if)# ipv6 address 2001:db8:acad:1::1/64
Router(config-if)# ipv6 address fe80::1 link-local
Router(config-if)# ospfv3 1 ipv6 area 0

Router(config)# interface GigabitEthernet0/0/1
Router(config-if)# ipv6 address 2001:db8:acad:2::1/64
Router(config-if)# ipv6 address fe80::1 link-local
Router(config-if)# ospfv3 1 ipv6 area 0
Router(config-if)# ospfv3 1 passive-interface
```

## Verificación de OSPFv3

```cisco
Router# show ospfv3 neighbor
          OSPFv3 1 tag  address-family ipv6 (router-id 1.1.1.1)
Neighbor ID     Pri   State           Dead Time   Interface ID    Interface
2.2.2.2           1   FULL/DR         00:00:34    2               GigabitEthernet0/0/0

Router# show ipv6 route ospf
O   2001:DB8:ACAD:3::/64 [110/2]
     via FE80::2, GigabitEthernet0/0/0
```
Nótese cómo el siguiente salto (`via FE80::2`) es la dirección Link-Local del router vecino.

## Errores comunes

- **No configurar el Router ID en una red puramente IPv6**: En un router sin direcciones IPv4 configuradas, OSPFv3 generará un mensaje de error en la consola (`%OSPFv3-4-NORTRID: OSPFv3 process 1 could not pick a router-id`) y permanecerá inactivo hasta que se ejecute el comando `router-id`.
- **Olvidar habilitar 'ipv6 unicast-routing'**: Sin este comando global, el router descarta paquetes de tránsito IPv6 y no procesa rutas.

## Checklist antes de avanzar

- [ ] Entiendo que el Router ID en OSPFv3 sigue siendo de 32 bits.
- [ ] Sé que las direcciones Link-Local (`fe80::`) son las que aparecen como Next-Hop.
- [ ] Conozco las direcciones multicast `FF02::5` y `FF02::6`.
- [ ] Sé cómo habilitar OSPFv3 directamente en la interfaz.
"""
    },
    {
        "filename": "06-hsrp-gateway-redundante.md",
        "content": """---
title: "HSRP: Protocolos de redundancia de primer salto (FHRP)"
order: 6
duration: 45
objectives:
  - "Comprender la necesidad de redundancia de puerta de enlace mediante First Hop Redundancy Protocols (FHRP)."
  - "Configurar HSRP (Hot Standby Router Protocol) en routers o switches multicapa Cisco con IP y MAC virtuales."
  - "Dominar los conceptos de Prioridad, Preemption e interfaz de seguimiento (Tracking) en HSRP."
examTopics: ["3.5"]
lab: "lab-14-hsrp-gateway-redundante"
quiz:
  - q: "¿Cuál es la función principal de HSRP (Hot Standby Router Protocol)?"
    options:
      - "Proporcionar una dirección IP y MAC virtual compartida entre dos o más routers para redundancia transparente del Gateway en los hosts."
      - "Balancear el tráfico de capa 2 entre diferentes switches troncales."
      - "Asignar direcciones IPv4 dinámicas a los clientes de la LAN."
      - "Acelerar la resolución de nombres DNS mediante almacenamiento en caché."
    answer: 0
    explain: "HSRP crea un router virtual con una IP y MAC virtual compartida; si el router activo falla, el router standby asume el control sin que los usuarios finales deban modificar su configuración de Default Gateway."
  - q: "¿Qué comando es indispensable para que un router con mayor prioridad recupere el rol de Router Activo una vez que regresa de una falla?"
    options:
      - "standby <group> preempt"
      - "standby <group> priority 150"
      - "standby <group> recover"
      - "standby <group> failover"
    answer: 0
    explain: "Por defecto, HSRP no es apropiativo (non-preemptive). El comando 'standby <group> preempt' es obligatorio para que el router reclame el rol de Activo cuando vuelve a estar operativo."
  - q: "¿Cuál es el formato de la dirección MAC virtual utilizada por HSRP versión 1?"
    options:
      - "0000.0c07.acXX (donde XX es el número de grupo HSRP en hexadecimal)"
      - "0000.5e00.01XX"
      - "0007.b400.01XX"
      - "0000.0c9f.fXXX"
    answer: 0
    explain: "En HSRPv1 la MAC virtual es 0000.0c07.acXX. En HSRPv2 es 0000.0c9f.fXXX, y en VRRP es 0000.5e00.01XX."
  - q: "¿Qué mecanismo de HSRP permite decrementar la prioridad del router activo si cae su enlace WAN ascendente hacia el proveedor de servicios?"
    options:
      - "Interface Tracking (standby track)"
      - "BPDU Guard"
      - "Dynamic ARP Inspection"
      - "Proxy ARP Reduction"
    answer: 0
    explain: "El seguimiento de interfaz (standby track) monitorea una interfaz externa; si esta cae, decrementa la prioridad de HSRP para permitir que el router standby asuma el rol activo."
---

## Para qué sirve este tema

En las computadoras y servidores de una red corporativa, el **Default Gateway (Puerta de Enlace)** se configura de forma estática o mediante DHCP con una única dirección IP. Si el router físico que posee esa IP se apaga, pierde energía o sufre un fallo de hardware, **todos los dispositivos de la subred quedan incomunicados con el exterior**, convirtiendo al gateway en un único punto de falla (*Single Point of Failure - SPOF*).

Los protocolos **FHRP (First Hop Redundancy Protocols)** resuelven este problema agrupando dos o más routers físicos para presentar **un único router virtual** ante los clientes de la LAN.

```text
                  [ Router 1 (Activo) ] ====== Enlace WAN ====== Internet
                 /  IP Física: 192.168.1.2
[ Hosts / PCs ] /
  Gateway: 192.168.1.1 (IP Virtual Compartida)
                \
                 \  IP Física: 192.168.1.3
                  [ Router 2 (Standby) ] ===== Enlace WAN ====== Internet
```

## Comparativa de Protocolos FHRP

| Protocolo | Propietario / Estándar | Roles de Routers | MAC Virtual | Multicast |
|---|---|---|---|---|
| **HSRPv1** | Propietario Cisco | Activo, Standby, Listen | `0000.0c07.acXX` | `224.0.0.2` (UDP 1985) |
| **HSRPv2** | Propietario Cisco (Soporta IPv6 y 4095 grupos) | Activo, Standby, Listen | `0000.0c9f.fXXX` | `224.0.0.102` |
| **VRRPv2/v3** | Estándar IEEE (RFC 5798) | Master, Backup | `0000.5e00.01XX` | `224.0.0.18` (IP proto 112) |
| **GLBP** | Propietario Cisco (Balanceo de carga activo) | AVG (Active Virtual Gateway), AVF | Varias MACs dinámicas | `224.0.0.102` |

## Conceptos Clave de HSRP

1. **Router Activo**: El router que atiende y reenvía activamente el tráfico enviado a la IP y MAC virtual. Responde a las peticiones ARP de los hosts.
2. **Router Standby**: Monitorea al router activo mediante mensajes *Hello* periódicos (por defecto cada 3 segundos). Si deja de recibir Hellos durante el tiempo *Hold* (por defecto 10 segundos), asume inmediatamente el rol activo.
3. **Prioridad**: Determina qué router será el activo. El valor por defecto es **100** (rango 1–255). El router con mayor prioridad gana. En caso de empate, gana la IP física más alta configurada en la interfaz HSRP.
4. **Preemption (`preempt`)**: Por defecto, un router con mayor prioridad **no derroca** a un router activo ya establecido. Habilitar `preempt` permite que el router preferido retome su rol de Activo tan pronto como se recupere.

## Configuración de HSRP en Cisco IOS

### Router 1 (Router Primario Preferido):
```cisco
Router1(config)# interface GigabitEthernet0/0/1
Router1(config-if)# ip address 192.168.1.2 255.255.255.0
Router1(config-if)# standby version 2
Router1(config-if)# standby 1 ip 192.168.1.1
Router1(config-if)# standby 1 priority 110
Router1(config-if)# standby 1 preempt
Router1(config-if)# standby 1 track GigabitEthernet0/0/0 20
```

### Router 2 (Router Secundario / Respaldo):
```cisco
Router2(config)# interface GigabitEthernet0/0/1
Router2(config-if)# ip address 192.168.1.3 255.255.255.0
Router2(config-if)# standby version 2
Router2(config-if)# standby 1 ip 192.168.1.1
Router2(config-if)# standby 1 priority 100
Router2(config-if)# standby 1 preempt
```

### Cómo funciona el Object Tracking:
En Router 1, la prioridad inicial es **110**. Si su interfaz WAN `GigabitEthernet0/0/0` cae, el comando `standby 1 track GigabitEthernet0/0/0 20` resta 20 puntos a su prioridad, reduciéndola a **90**. Como Router 2 tiene prioridad **100** y cuenta con `preempt`, Router 2 pasa a ser el Router Activo de forma inmediata, evitando un "agujero negro" de tráfico.

## Verificación de HSRP

```cisco
Router1# show standby brief
                     P indicates configured to preempt.
                     |
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Gi0/0/1     1    110 P Active  local           192.168.1.3     192.168.1.1

Router1# show standby
GigabitEthernet0/0/1 - Group 1 (version 2)
  State is Active
    5 state changes, last state change 00:04:12
  Virtual IP address is 192.168.1.1
  Active router is local
  Standby router is 192.168.1.3, priority 100 (expires in 8.128 sec)
  Priority 110 (configured 110)
    Track interface GigabitEthernet0/0/0 state Up decrement 20
  Preemption enabled
```

## Errores comunes

- **Versiones discordantes (HSRPv1 vs HSRPv2)**: HSRPv1 y HSRPv2 usan formatos de paquete y direcciones multicast incompatibles (`224.0.0.2` vs `224.0.0.102`). Si un router está en v1 y el otro en v2, ambos creerán que están solos y ambos se proclamarán **Activos** al mismo tiempo, provocando colisiones de IP virtual.
- **Olvidar el comando `preempt`**: Si el router primario se reinicia, cuando vuelva a encender se quedará en estado Standby aunque tenga prioridad 150, a menos que tenga configurado `standby <grp> preempt`.

## Checklist antes de avanzar

- [ ] Comprendo la necesidad de redundancia de primer salto y cómo la IP virtual protege a los hosts.
- [ ] Conozco las direcciones MAC virtuales de HSRPv1 (`0000.0c07.acXX`) y HSRPv2 (`0000.0c9f.fXXX`).
- [ ] Sé cómo configurar prioridad, preemption y tracking de interfaz.
- [ ] Sé interpretar la salida del comando `show standby brief`.
"""
    }
]
