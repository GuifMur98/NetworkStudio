---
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
