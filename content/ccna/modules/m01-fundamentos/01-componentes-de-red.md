---
title: "Componentes de red y topologías"
order: 1
duration: 35
objectives:
  - "Identificar la función de routers, switches, firewalls, access points, controladores y endpoints."
  - "Diferenciar un switch de capa 2 de uno de capa 3 y explicar dónde termina un dominio de broadcast."
  - "Reconocer topologías de campus de dos y tres niveles, spine-leaf, SOHO y WAN."
examTopics: ["1.1", "1.2"]
quiz:
  - q: "¿Qué dispositivo divide un dominio de broadcast?"
    options:
      - "Un switch de capa 2"
      - "Un router o un switch de capa 3 con interfaces routed"
      - "Un access point en modo autónomo"
      - "Un hub"
    answer: 1
    explain: "Los routers y las interfaces routed de un switch de capa 3 no reenvían broadcasts, por lo que separan dominios de broadcast."
  - q: "En una arquitectura de tres niveles, ¿qué función cumple la capa de distribución?"
    options:
      - "Conectar únicamente dispositivos finales"
      - "Agregar los switches de acceso y aplicar políticas entre VLANs"
      - "Proporcionar acceso a Internet exclusivamente"
      - "Reemplazar a los routers de núcleo"
    answer: 1
    explain: "La distribución agrega el acceso, concentra enlaces y aplica políticas; el núcleo transporta tráfico entre bloques."
  - q: "¿Qué protocolo usan los AP lightweight para comunicarse con el WLC?"
    options:
      - "CAPWAP"
      - "STP"
      - "LACP"
      - "HSRP"
    answer: 0
    explain: "CAPWAP encapsula el tráfico de control y de datos entre el AP lightweight y el controlador inalámbrico."
  - q: "¿Cuál es una característica de una topología spine-leaf?"
    options:
      - "Cada leaf se conecta solo a otro leaf"
      - "Todos los leaf se conectan a todos los spine, con latencia predecible"
      - "Requiere STP para evitar bucles en cada enlace"
      - "Solo admite dos switches en total"
    answer: 1
    explain: "En spine-leaf cada leaf tiene un enlace a cada spine; el enrutamiento reemplaza a STP y el número de saltos es constante."
---

## Para qué sirve este tema

Antes de configurar un solo comando necesitas reconocer qué caja hace qué. El examen CCNA evalúa
la función de los componentes y la topología donde viven. Este tema es el mapa mental de todo el
curso: si sabes dónde está el límite de un dominio de broadcast y qué dispositivo toma cada
decisión, los siguientes módulos se ordenan solos.

## Dispositivos finales y servidores

Un **endpoint** es cualquier equipo que origina o consume tráfico: PC, laptop, teléfono IP, cámara,
impresora, sensor. Se conecta a la red por una **NIC** (Network Interface Card), que tiene una
dirección MAC de 48 bits.

El modelo **cliente-servidor** describe la aplicación, no la topología: el cliente inicia la
petición y el servidor responde. Un mismo host puede ser cliente de un servicio y servidor de otro.
En una red de campus los servidores suelen agruparse en un bloque o *server farm*, con switches de
acceso redundantes y, a veces, balanceadores de carga.

## Switches: capa 2 y capa 3

Un **switch de capa 2** aprende direcciones MAC de origen y las asocia al puerto por donde llegó.
Esa tabla se consulta para reenviar cada trama:

```text
SW1# show mac address-table
Mac Address Table
-------------------------------------------
Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
10      0050.56aa.0001    DYNAMIC     Gi0/1
10      0050.56aa.0002    DYNAMIC     Gi0/2
```

Características que debes dominar:

- **Microsegmentación**: cada puerto es su propio dominio de colisión; con full duplex no hay CSMA/CD.
- **Dominio de broadcast**: todos los puertos de la misma VLAN comparten broadcasts. Un switch de
  capa 2 no los detiene.
- **Switch de capa 3**: además de switching, enruta. Puede tener **SVIs** (interfaces virtuales por
  VLAN) o **routed ports** (un puerto que ya no es switchport y tiene IP). Sus interfaces routed
  separan dominios de broadcast.
- **Store-and-forward** vs **cut-through**: el primero recibe la trama completa y verifica el FCS;
  el segundo reenvía apenas lee la MAC de destino. Cisco usa store-and-forward por defecto.

## Routers

Un router toma decisiones por **dirección IP de destino** usando su tabla de routing. Cada interfaz
es un dominio de broadcast distinto y, normalmente, una subred distinta. El router es el
**default gateway** de los hosts de esa subred: si el destino no es local, el host envía la trama a
la MAC del gateway.

```text
R1# show ip route
Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP
       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area

Gateway of last resort is 203.0.113.1 to network 0.0.0.0

     192.168.10.0/24 is variably subnetted, 2 subnets, 2 masks
C       192.168.10.0/24 is directly connected, GigabitEthernet0/0
L       192.168.10.1/32 is directly connected, GigabitEthernet0/0
O    10.20.30.0/24 [110/2] via 192.168.10.2, 00:04:12, GigabitEthernet0/0
S*   0.0.0.0/0 [1/0] via 203.0.113.1
```

La letra indica el origen de la ruta, el primer número entre corchetes es la **distancia
administrativa** y el segundo la **métrica**. El `*` marca la ruta por defecto.

## Firewalls, IPS y controladores

- **Firewall**: filtra tráfico entre zonas de confianza distinta. Un **NGFW** (next-generation
  firewall) agrega inspección de aplicación, IPS, antivirus y filtrado URL.
- **IPS**: inspecciona el tráfico en busca de firmas y comportamiento malicioso; puede bloquear.
  **IDS** solo alerta.
- **Access point (AP)**: puentea clientes inalámbricos hacia la LAN. Un **AP autónomo** se configura
  solo; un **AP lightweight** depende de un **WLC** (Wireless LAN Controller) y se comunica por
  **CAPWAP**. El WLC centraliza SSIDs, seguridad y roaming.
- **Controlador**: en wireless es el WLC; en redes definidas por software es un controlador SDN que
  programa los dispositivos mediante APIs.

| Dispositivo | Decide por | ¿Rompe dominio de broadcast? | Función típica |
|---|---|---|---|
| Hub | Nada (repite) | No | Obsoleto |
| Switch L2 | MAC | No | Acceso de usuarios |
| Switch L3 | MAC + IP | Sí, en routed ports/SVIs | Distribución y núcleo |
| Router | IP | Sí | WAN, default gateway |
| Firewall | IP, puerto, aplicación | Sí | Perímetro y segmentación |
| AP | MAC/SSID | No | Acceso inalámbrico |
| WLC | SSID, políticas | No | Gestión central de APs |

## Topologías

**Estrella**: todos los equipos se conectan a un nodo central. Es la base de Ethernet con switches.
**Malla completa**: cada nodo se conecta con todos; máxima redundancia y costo. **Malla parcial**:
solo algunos enlaces redundantes. **Híbrida**: combinación de las anteriores.

En campus:

- **Dos niveles (collapsed core)**: acceso y distribución/núcleo fusionados. Común en redes pequeñas
  y medianas.
- **Tres niveles**: acceso, distribución y núcleo. El acceso conecta usuarios; distribución aplica
  políticas y agrega; el núcleo transporta rápido entre bloques.
- **Spine-leaf**: propia de data centers. Cada *leaf* se conecta a todos los *spine*; no hay STP
  porque se enruta en capa 3. El número de saltos es predecible y el ancho de banda es uniforme.

**SOHO** (small office/home office): un router inalámbrico integra router, switch, AP, firewall y
DHCP. **WAN**: interconecta sedes a través de un proveedor; puede ser MPLS, Metro Ethernet, Internet
con VPN, entre otras.

```text
Campus de tres niveles            Spine-leaf
   [Core]                            [Spine1] [Spine2]
   /    \                              |  \   /  |
[Dist1] [Dist2]                     [Leaf1] [Leaf2] [Leaf3]
   |       |                           |       |       |
[Acceso] [Acceso]                    servidores y hosts
```

## Errores comunes

- Creer que un switch de capa 2 separa VLANs o broadcasts por sí solo: las VLANs separan dominios
  de broadcast, pero el switch sigue siendo un solo dispositivo de capa 2.
- Confundir un AP lightweight con un router inalámbrico: el AP no enruta ni hace NAT.
- Asumir que “malla” siempre significa malla completa: en el examen puede ser parcial.
- Olvidar que un puerto de switch con `no switchport` deja de comportarse como puerto de acceso.

## Checklist antes de avanzar

- [ ] Puedo explicar la diferencia entre hub, switch L2, switch L3 y router.
- [ ] Sé qué dispositivo es el default gateway de una VLAN.
- [ ] Reconozco las topologías de dos niveles, tres niveles y spine-leaf.
- [ ] Entiendo qué hace un WLC y qué protocolo usa con sus AP.
- [ ] Puedo leer una tabla MAC y una tabla de routing básica.
