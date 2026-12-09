---
title: "DHCPv6 y SLAAC: Métodos de autoconfiguración en IPv6"
order: 3
duration: 45
objectives:
  - "Diferenciar los 3 métodos de autoconfiguración IPv6: SLAAC puro, Stateless DHCPv6 y Stateful DHCPv6."
  - "Comprender el rol de los mensajes Router Advertisement (RA), Router Solicitation (RS) y los flags M y O."
  - "Configurar un router Cisco para emitir flags y actuar como servidor DHCPv6 Stateful y Stateless."
examTopics: ["4.3", "4.3.a"]
lab: "lab-17-dhcpv6-stateful"
quiz:
  - q: "En SLAAC (Stateless Address Autoconfiguration), ¿cómo obtiene el cliente su dirección IPv6 de 128 bits?"
    options:
      - "Recibe el prefijo /64 del router mediante un mensaje RA y genera su propio Interface ID de 64 bits (vía EUI-64 o aleatorio)."
      - "El router le asigna una IP completa y la guarda en una base de datos local."
      - "Un servidor DHCPv4 le entrega la IP traducida mediante NAT64."
      - "El cliente lee la dirección de su archivo local hosts."
    answer: 0
    explain: "Con SLAAC, el router envía el prefijo de red en el mensaje RA (ICMPv6 Tipo 134); el cliente combina ese prefijo de 64 bits con un Interface ID de 64 bits generado localmente."
  - q: "¿Qué valor deben tener los flags M (Managed) y O (Other) en el mensaje RA para activar Stateless DHCPv6?"
    options:
      - "Flag M = 0, Flag O = 1"
      - "Flag M = 1, Flag O = 0"
      - "Flag M = 0, Flag O = 0"
      - "Flag M = 1, Flag O = 1"
    answer: 0
    explain: "Stateless DHCPv6 utiliza M=0 (el cliente usa SLAAC para crear su IP) y O=1 (el cliente consulta al servidor DHCPv6 para obtener otra información, como servidores DNS)."
  - q: "¿Cuál es el flag que, al activarse (M=1), obliga a los clientes a obtener su dirección IPv6 completa y parámetros desde un servidor DHCPv6 Stateful?"
    options:
      - "Managed Address Configuration flag (Flag M)"
      - "Other Configuration flag (Flag O)"
      - "Autonomous Address Allocation flag (Flag A)"
      - "Router Lifetime flag"
    answer: 0
    explain: "El flag M (Managed) indica al host que debe ignorar la generación SLAAC y acudir a un servidor DHCPv6 para que le entregue una dirección IPv6 (Stateful)."
  - q: "¿Cuáles son los puertos UDP utilizados por el protocolo DHCPv6?"
    options:
      - "UDP 546 (Cliente) y UDP 547 (Servidor)"
      - "UDP 67 (Servidor) y UDP 68 (Cliente)"
      - "UDP 53 (Servidor) y UDP 54 (Cliente)"
      - "UDP 161 y UDP 162"
    answer: 0
    explain: "DHCPv6 utiliza los puertos UDP 546 para clientes y UDP 547 para servidores y agentes de retransmisión."
---

## Para qué sirve este tema

En **IPv6**, no existe una única manera de obtener direccionamiento dinámico. El diseño de IPv6 introdujo **SLAAC (Stateless Address Autoconfiguration)**, una tecnología revolucionaria que permite a cualquier dispositivo conectarse a la red y autoconfigurar su dirección IP pública global **sin necesidad de un servidor DHCP**.

Sin embargo, para redes corporativas donde se requiere control estricto de auditoría o entrega de servidores DNS personalizados, IPv6 proporciona una combinación flexible entre **SLAAC**, **Stateless DHCPv6** y **Stateful DHCPv6**, controlada a través de las banderas (*flags*) de los mensajes **ICMPv6 Router Advertisement (RA)**.

## Los 3 Métodos de Asignación Dinámica en IPv6

```text
[ ¿Cómo obtiene el host su IP y DNS? ]
        │
        ├── 1. SLAAC Puro: IP autogenerada (SLAAC) + Gateway (del Router RA). No hay servidor DHCP.
        │
        ├── 2. Stateless DHCPv6: IP autogenerada (SLAAC) + DNS/Dominio entregado por servidor DHCPv6.
        │
        └── 3. Stateful DHCPv6: IP entregada por DHCPv6 + DNS/Dominio entregado por servidor DHCPv6 (Igual que en IPv4).
```

### Tabla Comparativa de Flags RA (M y O)

| Método | Flag M (Managed) | Flag O (Other) | ¿Quién da la IP? | ¿Quién da el DNS? |
|---|---|---|---|---|
| **SLAAC Puro** | 0 | 0 | El propio host vía prefijo RA | Router RA (opción RDNSS) o ninguno |
| **Stateless DHCPv6** | 0 | **1** | El propio host vía prefijo RA | **Servidor DHCPv6** |
| **Stateful DHCPv6** | **1** | 0 (o 1) | **Servidor DHCPv6** | **Servidor DHCPv6** |

## Mensajes ICMPv6, Generación de Interface ID y DAD

El funcionamiento de SLAAC y DHCPv6 depende del protocolo **NDP (Neighbor Discovery Protocol)** sobre ICMPv6:

- **RS (Router Solicitation - Tipo 133)**: Emitido por el host hacia la dirección multicast `FF02::2` (All-Routers) al conectarse para solicitar parámetros de red de inmediato.
- **RA (Router Advertisement - Tipo 134)**: Emitido periódicamente por el router hacia `FF02::1` (All-Nodes) cada ~200 segundos o en respuesta a un RS. Contiene el prefijo `/64`, el Default Gateway (la dirección **Link-Local** del router), el MTU y los flags **A** (*Autonomous*), **M** y **O**.

Cuando un cliente utiliza **SLAAC** (`A = 1`), combina el prefijo `/64` recibido en el RA con un **Interface ID de 64 bits** generado localmente mediante uno de dos mecanismos:
1. **EUI-64**: Toma la dirección MAC de 48 bits, inserta `FFFE` en el centro e invierte el 7.º bit (bit U/L) del primer byte.
2. **Generación Aleatoria / Privacy Extensions (RFC 8981)**: Sistemas operativos modernos (Windows, Linux, macOS) generan un Interface ID pseudoaleatorio para evitar el rastreo de dispositivos basado en la MAC física.

Antes de usar la nueva dirección en estado *Preferred*, todo host ejecuta **DAD (Duplicate Address Detection)** enviando un **Neighbor Solicitation (NS - Tipo 135)** hacia la propia dirección candidata; si nadie responde con un **Neighbor Advertisement (NA - Tipo 136)**, confirma su unicidad en el enlace.

Por su parte, **Stateful DHCPv6** emplea el ciclo de 4 mensajes **SARR** (`Solicit` -> `Advertise` -> `Request` -> `Reply`) hacia la dirección multicast `FF02::1:2` (**All_DHCP_Relay_Agents_and_Servers**) usando los puertos **UDP 546 (cliente)** y **UDP 547 (servidor)**, identificando a los clientes mediante un **DUID (DHCP Unique Identifier)** en lugar de depender únicamente de la MAC.

## Configuración de Stateful, Stateless y Relay DHCPv6 en Cisco IOS

En modo **Stateful**, el router actúa como servidor DHCPv6 asignando direcciones IP completas y registrando cada concesión:

```cisco
Router(config)# ipv6 unicast-routing

! Paso 1: Crear el pool DHCPv6 Stateful
Router(config)# ipv6 dhcp pool POOL_IPV6_CORP
Router(config-dhcpv6)# address prefix 2001:db8:acad:10::/64
Router(config-dhcpv6)# dns-server 2001:4860:4860::8888
Router(config-dhcpv6)# domain-name empresa.com

! Paso 2: Asociar el pool y activar Flag M (Managed) en la interfaz LAN
Router(config)# interface GigabitEthernet0/0/1
Router(config-if)# ipv6 address 2001:db8:acad:10::1/64
Router(config-if)# ipv6 dhcp server POOL_IPV6_CORP
Router(config-if)# ipv6 nd managed-config-flag
```

En modo **Stateless**, el cliente crea su IP mediante SLAAC y consulta al servidor DHCPv6 únicamente por DNS y dominio:

```cisco
Router(config)# ipv6 dhcp pool POOL_SOLO_DNS
Router(config-dhcpv6)# dns-server 2001:4860:4860::8888
Router(config-dhcpv6)# domain-name empresa.com

Router(config)# interface GigabitEthernet0/0/1
Router(config-if)# ipv6 dhcp server POOL_SOLO_DNS
! Activar Flag O (Other) manteniendo M=0
Router(config-if)# ipv6 nd other-config-flag
```

Si el servidor DHCPv6 central reside en otra subred (por ejemplo, `2001:db8:acad:99::10`), se configura un **DHCPv6 Relay Agent** en la interfaz LAN del router local:
```cisco
Router(config)# interface GigabitEthernet0/0/1
Router(config-if)# ipv6 dhcp relay destination 2001:db8:acad:99::10
```

## Verificación de DHCPv6

```cisco
Router# show ipv6 dhcp pool
Router# show ipv6 dhcp binding
Client: FE80::A00:27FF:FE12:3456
  DUID: 0001000129B4...
  Username : connected
  IA NA: IA ID 0x00040001, T1 43200, T2 69120
    Address: 2001:DB8:ACAD:10:15::2
            preferred lifetime 86400, valid lifetime 172800

Router# show ipv6 interface GigabitEthernet0/0/1
```

## Errores comunes

- **Olvidar que 'ipv6 unicast-routing' es requisito para que el router envíe RAs**: Si este comando no está activo, el router no transmite mensajes RA y los clientes nunca podrán usar SLAAC ni descubrir los flags de la red.
- **Confundir el rol de los flags M y O**: Recordar que `M` viene de *Managed* (Stateful completo) y `O` viene de *Other Information* (Stateless, solo DNS).

## Checklist antes de avanzar

- [ ] Comprendo la diferencia entre SLAAC, Stateless DHCPv6 y Stateful DHCPv6.
- [ ] Conozco las funciones de los mensajes RS (Tipo 133) y RA (Tipo 134).
- [ ] Sé qué significan los flags M (Managed) y O (Other).
- [ ] Conozco los puertos UDP de DHCPv6 (546 cliente y 547 servidor).
