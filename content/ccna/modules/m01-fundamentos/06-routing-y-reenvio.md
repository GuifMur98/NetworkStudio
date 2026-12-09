---
title: "Routing, reenvío y tabla de rutas"
order: 6
duration: 40
objectives:
  - "Explicar cómo un router elige la mejor ruta con longest prefix match y distancia administrativa."
  - "Leer una tabla de routing e identificar rutas connected, static y dinámicas."
  - "Describir ARP, el default gateway y el uso de ping y traceroute para diagnosticar."
examTopics: ["1.6", "3.1", "3.2"]
lab: "lab-01-configuracion-basica"
quiz:
  - q: "¿Qué ruta gana si existen 10.1.0.0/16 y 10.1.2.0/24 para el destino 10.1.2.5?"
    options:
      - "La /16 por ser más antigua"
      - "La /24 por longest prefix match"
      - "La de mayor distancia administrativa"
      - "Se balancean"
    answer: 1
    explain: "Longest prefix match elige siempre la máscara más específica que coincida."
  - q: "¿Cuál es la distancia administrativa de una ruta estática?"
    options:
      - "0"
      - "1"
      - "90"
      - "110"
    answer: 1
    explain: "La ruta estática tiene AD 1; connected es 0, OSPF 110 y EIGRP 90."
  - q: "¿Qué hace un host cuando el destino no está en su subred?"
    options:
      - "Envía ARP por la red remota"
      - "Envía la trama a la MAC de su default gateway"
      - "Descarta el paquete"
      - "Hace broadcast a 255.255.255.255"
    answer: 1
    explain: "El host resuelve la MAC del gateway y le entrega la trama; el router se encarga del resto."
  - q: "¿Qué comando muestra la ruta que sigue un paquete salto a salto?"
    options:
      - "ping"
      - "traceroute"
      - "show arp"
      - "show mac address-table"
    answer: 1
    explain: "traceroute usa TTL creciente y mensajes ICMP para descubrir cada salto."
---

## Para qué sirve este tema

Cuando un paquete sale de su red local hacia otro segmento o Internet, depende por completo de las decisiones de los routers de Capa 3. Comprender cómo se puebla la tabla de enrutamiento, en qué orden exacto decide el router (**Longest Prefix Match** frente a **Distancia Administrativa** y **Métrica**) y cómo interactúa el routing IP con **ARP** y el **default gateway** permite diagnosticar cualquier caída de conectividad en minutos.

## Plano de control, distancia administrativa y longest prefix match

Un router separa dos planos: el **plano de control** (construir la tabla de routing) y el **plano de datos** (reenviar cada paquete reescribiendo las cabeceras L2 y decrementando el TTL). La confiabilidad de cada fuente de rutas se mide con la **Distancia Administrativa (AD)**:

| Origen de la ruta | Código | AD | Descripción operativa |
| :--- | :---: | :---: | :--- |
| Connected | `C` / `L` | `0` | Subred de interfaz `up/up` (`L` es la IP `/32` local) |
| Static | `S` / `S*` | `1` | Ruta manual (`S*` indica ruta candidata por defecto) |
| eBGP | `B` | `20` | Enrutamiento externo entre sistemas autónomos |
| EIGRP (interno) | `D` | `90` | Protocolo avanzado por vector distancia |
| OSPF | `O` / `O IA` | `110` | Protocolo de estado de enlace estándar abierto |
| RIP | `R` | `120` | Vector distancia clásico por conteo de saltos |

Las dos reglas de decisión en Cisco IOS son:

1. **Instalación en la RIB (AD y Métrica)**: Si dos fuentes anuncian exactamente el **mismo prefijo y máscara**, el router instala la de **menor AD**. Dentro de un mismo protocolo gana la **menor métrica**; si hay empate, realiza **equal-cost load balancing**.
2. **Reenvío de paquetes (Longest Prefix Match)**: Al reenviar tráfico, gana siempre la ruta instalada con la **máscara más específica (más larga)**, sin importar su AD.

```text
R1# show ip route
C    10.1.0.0/16 is directly connected, GigabitEthernet0/0
S    10.1.2.0/24 [1/0] via 192.168.1.2
O    10.1.2.128/25 [110/2] via 192.168.1.3, 00:08:15, GigabitEthernet0/1
S*   0.0.0.0/0 [1/0] via 203.0.113.1
```

Para un destino `10.1.2.130`, coinciden las cuatro rutas, pero el router elige `10.1.2.128/25` porque `/25` es más específico que `/24`, `/16` o `/0`, pese a tener AD `110`.

## Anatomía de una entrada, ARP y default gateway

Cada entrada en `show ip route` expone código, prefijo, `[AD/Métrica]`, *next-hop*, antigüedad e interfaz de salida:

```text
O    10.20.30.0/24 [110/2] via 192.168.10.2, 00:04:12, GigabitEthernet0/0
│    │              │   │   │                  │         └─ interfaz de salida
│    │              │   │   │                  └─ tiempo desde aprendizaje
│    │              │   │   └─ next-hop
│    │              │   └─ métrica (ej. costo OSPF)
│    │              └─ distancia administrativa
│    └─ prefijo destino
└─ código de origen (O = OSPF)
```

Al enviar tráfico IPv4, el host compara el destino con su máscara local:
- **Misma subred**: Consulta su caché **ARP**; si falta la entrada, emite un **ARP Request** broadcast (`FF:FF:FF:FF:FF:FF`) y recibe un **ARP Reply** unicast con la MAC del destino.
- **Red remota**: Resuelve por ARP la MAC de su **default gateway** y le entrega la trama Ethernet para que el router la reenvíe en Capa 3. IPv6 sustituye ARP por **Neighbor Discovery (NS/NA)**.

## Configuración de rutas estáticas y diagnóstico

```text
R1(config)# ip route 10.20.30.0 255.255.255.0 192.168.10.2
R1(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1
R1(config)# ipv6 route 2001:db8:20::/64 2001:db8:10::2
R1(config)# ipv6 route ::/0 2001:db8:10::1
```

En Ethernet conviene indicar la IP del *next-hop* (evitando depender de *proxy ARP* en cada salto). Para verificar tablas y aislar fallas salto a salto:

```text
R1# show ip arp
Internet  192.168.10.10          12   0050.56aa.0010  ARPA   GigabitEthernet0/0

R1# ping 10.20.30.40
!!!!!
Success rate is 100 percent (5/5), round-trip min/avg/max = 1/2/4 ms

R1# traceroute 10.20.30.40
  1 192.168.10.2 1 msec 1 msec 1 msec
  2 10.20.30.40 2 msec 2 msec 2 msec
```

En `ping`, `!` confirma éxito, `.` indica timeout (falta retorno o firewall) y `U` indica destino inalcanzable. En `traceroute`, `* * *` en un salto intermedio suele deberse a filtrado ICMP o ruta asimétrica.

## Errores comunes

- **Creer que la AD desempata prefijos de distinta longitud**: Entre `/24` (OSPF) y `/16` (estática), siempre gana `/24` por Longest Prefix Match.
- **Olvidar la ruta de retorno**: El paquete puede alcanzar el destino pero no volver si el router remoto desconoce la red origen.
- **Configurar un *next-hop* inalcanzable**: Si la interfaz hacia el *next-hop* está caída, la ruta estática no se instala en la tabla.
- **Omitir el *next-hop* en interfaces Ethernet**: Usar solo la interfaz de salida falla si el vecino desactiva `ip proxy-arp`.
- **No validar gateway o máscara en el host**: Un *default gateway* erróneo impide salir incluso con el router bien configurado.

## Checklist antes de avanzar

- [ ] Diferencio plano de control y plano de datos en un router Cisco.
- [ ] Recuerdo las AD de Connected (`0`), Static (`1`), EIGRP (`90`), OSPF (`110`) y RIP (`120`).
- [ ] Resuelvo Longest Prefix Match entre prefijos superpuestos.
- [ ] Explico cómo ARP obtiene la MAC del destino local frente al default gateway.
- [ ] Configuro rutas estáticas IPv4/IPv6 y diagnostico con `ping`, `traceroute` y `show ip route`.
