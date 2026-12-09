---
title: "Network Assurance: SPAN, RSPAN, ERSPAN, Flexible NetFlow, Conditional Debug y EEM"
order: 20
duration: 45
objectives:
  - "Capturar tráfico selectivo en redes conmutadas y enrutadas mediante SPAN local, RSPAN sobre trunk 802.1Q y ERSPAN encapsulado en GRE."
  - "Desplegar Flexible NetFlow (FNF) e IPFIX con Flow Record, Flow Exporter y Flow Monitor para visibilidad L3/L4."
  - "Aplicar Conditional Debugs seguros en producción y automatizar respuestas locales con Embedded Event Manager (EEM)."
examTopics: ["ENCOR 4.1", "ENCOR 4.2", "ENCOR 4.3", "ENARSI 4.3"]
lab: "ccnp-16-span-rspan"
quiz:
  - q: "¿Cuál es un requisito obligatorio en RSPAN para transportar tráfico espejado entre dos switches a través de enlaces troncales 802.1Q?"
    options:
      - "Crear una VLAN dedicada con el comando 'remote-span' en todos los switches de origen, tránsito y destino."
      - "Encapsular cada trama espejada en un túnel IPsec IKEv2 entre ambos switches."
      - "Desactivar MAC address learning únicamente en los puertos de acceso de usuarios."
      - "Configurar la interfaz destino en el switch final con una dirección IP de bucle invertido."
    answer: 0
    explain: "La VLAN RSPAN lleva la marca 'remote-span' (que desactiva el aprendizaje MAC en esa VLAN) y debe estar permitida en los trunks 802.1Q entre origen y destino."
  - q: "¿Qué ventaja principal aporta ERSPAN (Encapsulated Remote SPAN) frente a RSPAN?"
    options:
      - "Encapsula las tramas espejadas en túneles GRE sobre IP (protocolo IP 47), permitiendo atravesar dominios L3 enrutados sin depender de una VLAN L2 continua."
      - "Comprime las tramas Ethernet eliminando las cabeceras TCP/UDP para ahorrar ancho de banda."
      - "Solo requiere configurar una ACL estándar en el switch origen sin definir sesión monitor."
      - "Funciona exclusivamente sobre enlaces serie PPP sin soporte Ethernet."
    answer: 0
    explain: "ERSPAN usa encapsulación GRE sobre IP unicast, lo que permite enviar copias de paquetes desde un campus remoto hasta un analizador central atravesando routers L3."
  - q: "En Flexible NetFlow (FNF), ¿cuál de los tres componentes define exactamente qué campos clave (key fields) y contadores (non-key fields) se miden por flujo?"
    options:
      - "Flow Record"
      - "Flow Exporter"
      - "Flow Monitor"
      - "Flow Sampler"
    answer: 0
    explain: "El Flow Record especifica los campos match (key) que identifican el flujo y los campos collect (non-key); el Exporter define el destino UDP y el Monitor los vincula a la interfaz."
  - q: "Dentro de un applet de Embedded Event Manager (EEM) que intercepta eventos de consola con 'event cli pattern', ¿qué hace la instrucción 'sync no' junto con 'skip yes'?"
    options:
      - "Impide que el comando introducido por el usuario se ejecute en el parser IOS tras coincidir con el patrón, protegiendo al equipo frente a comandos peligrosos."
      - "Sincroniza automáticamente los relojes NTP de todos los vecinos CDP."
      - "Guarda la running-config en NVRAM antes de reiniciar el router."
      - "Convierte el applet EEM en un script Tcl almacenado en flash:"
    answer: 0
    explain: "Con 'event cli pattern ... sync yes' (o evaluación síncrona antes de ejecutar), 'skip yes' instruye al CLI a omitir la ejecución del comando interceptado."
---

## Para qué sirve este tema

Cuando una aplicación sufre microcortes o latencia intermitente, un `ping` resulta insuficiente. El ingeniero CCNP necesita inspeccionar paquetes reales con **SPAN, RSPAN y ERSPAN**, auditar conversaciones L3/L4 a escala mediante **Flexible NetFlow / IPFIX**, depurar fallos puntuales sin colapsar la CPU con **Conditional Debugs** y automatizar reacciones locales en milisegundos mediante **Embedded Event Manager (EEM)** cuando ocurre un evento `syslog` o cae un objeto `track`.

## Espejado de Tráfico: SPAN, RSPAN y ERSPAN

Cisco implementa tres modalidades de *port mirroring* según la ubicación del analizador (Wireshark o colector NDR):

| Modalidad | Alcance topológico | Transporte | Consideraciones operativas |
| :--- | :--- | :--- | :--- |
| **SPAN Local** | Mismo switch o stack. | Copia directa en el ASIC local. | El puerto destino no reenvía tráfico normal de usuarios (salvo `ingress` explícito). |
| **RSPAN** | Múltiples switches en **Layer 2**. | VLAN dedicada con atributo `remote-span` sobre trunks 802.1Q. | Debe declararse `remote-span` en origen, tránsito y destino para desactivar MAC learning. |
| **ERSPAN** | Extremo a extremo sobre **red L3**. | Túnel **GRE (protocolo IP 47)** unicast. | Soporta filtrado ACL y atraviesa routers L3 hasta un colector central. |

```text
! --- SW1 (Origen RSPAN) ---
vlan 999
 name RSPAN_MONITOR
 remote-span
!
monitor session 1 source interface GigabitEthernet0/1 both
monitor session 1 destination remote vlan 999

! --- SW2 (Destino RSPAN hacia analizador en Gi0/2) ---
vlan 999
 name RSPAN_MONITOR
 remote-span
!
monitor session 1 source remote vlan 999
monitor session 1 destination interface GigabitEthernet0/2
```

En plataformas **ERSPAN** (Catalyst 9000, Nexus, C8000), `monitor session 1 type erspan-source` define `erspan-id`, `destination ip` y `origin ip address`, encapsulando cada trama en GRE sin extender VLANs por el backbone.

## Flexible NetFlow (FNF), IPFIX y Conditional Debugs

Mientras SPAN duplica cargas completas de paquetes, **Flexible NetFlow** exporta metadatos resumidos de cada flujo hacia un colector por UDP (**IPFIX / RFC 7011** es el estándar abierto basado en NetFlow v9). Su configuración modular separa tres bloques:
1. **`flow record`:** Especifica claves únicas (`match`: IPs, protocolo, puertos, ToS) y métricas (`collect`: bytes, paquetes, interfaz de salida, timestamps).
2. **`flow exporter`:** Define IP del colector, puerto UDP (`2055`/`9995`), interfaz `source` y protocolo (`netflow-v9` o `ipfix`).
3. **`flow monitor`:** Vincula `record` + `exporter`, fija *timeouts* de caché (`active`/`inactive`) y se aplica en la interfaz con `ip flow monitor <NOMBRE> input`.

```text
flow record FNF-CORP-REC
 match ipv4 protocol
 match ipv4 source address
 match ipv4 destination address
 match transport destination-port
 collect interface output
 collect counter bytes long
 collect counter packets long
!
flow exporter FNF-COLLECTOR
 destination 10.250.0.50
 source Loopback0
 transport udp 2055
 export-protocol netflow-v9
!
flow monitor FNF-CORP-MON
 exporter FNF-COLLECTOR
 record FNF-CORP-REC
 cache timeout active 60
!
interface GigabitEthernet0/1
 ip flow monitor FNF-CORP-MON input
```

### Conditional Debugs seguros

Ejecutar `debug ip packet` globalmente en producción puede llevar la CPU al 100 %. Para aislar un fallo en vivo se restringe el alcance:

| Comando | Alcance del filtro | Aplicación típica |
| :--- | :--- | :--- |
| `debug condition interface Gi0/1` | Solo eventos ligados a `Gi0/1`. | Fallos de adyacencia OSPF o NAT en un enlace concreto. |
| `debug condition ip 10.50.1.10` | Solo tráfico hacia/desde esa IP. | Depuración selectiva de IKEv2/BGP con un peer específico. |
| `debug ip packet 101 detail` | Restringido mediante ACL extendida `101`. | Verificación de tráfico punted-to-CPU. |
| `undebug all` + `clear debug condition all` | Detiene toda depuración activa. | Limpieza obligatoria tras capturar evidencia. |

## Automatización en Caja con Embedded Event Manager (EEM)

**EEM** monitoriza eventos internos mediante detectores (*track*, *syslog*, *cli*, *timer*, *snmp*) y ejecuta acciones automatizadas (**Applets CLI** o scripts **Tcl**) localmente, incluso si se pierde conectividad hacia el controlador central.

Cada applet define un disparador `event` y pasos `action` ordenados lexicográficamente (`1.0`, `2.0`, `3.0`). Si el applet intercepta un comando mediante `event cli pattern "..." sync yes`, terminar con `exit 0` bloquea la ejecución original del comando mientras `exit 1` la permite.

```text
configure terminal
event manager applet EEM-WAN-FAILOVER
 event track 1 state down
 action 1.0 syslog priority critical msg "EEM: Track 1 DOWN - Etiquetando interfaz Gi0/0"
 action 2.0 cli command "enable"
 action 2.1 cli command "configure terminal"
 action 2.2 cli command "interface GigabitEthernet0/0"
 action 2.3 cli command "description WAN-PRIMARY [DEGRADADA POR IP SLA]"
 action 2.4 cli command "end"
!
event manager applet BLOQUEAR-DEBUG-ALL
 event cli pattern "^debug all" sync yes
 action 1.0 syslog msg "EEM: Bloqueado intento de debug all sin filtro"
 action 2.0 puts "ERROR: Use Conditional Debug (debug condition ...)"
 exit 0
```

Comandos de validación en IOS-XE:

```text
R1# show event manager policy registered
R1# show event manager history events
R1# show flow monitor FNF-CORP-MON statistics
R1# show monitor session 1
```

## Errores comunes

- **Omitir `remote-span` en switches de tránsito RSPAN:** Provoca aprendizaje de MACs duplicadas en la VLAN de monitoreo y pérdida intermitente de tramas capturadas.
- **No fijar `source <interfaz>` en `flow exporter`:** Si cambia la IP origen de exportación al caer un enlace físico, el colector descarta plantillas hasta el siguiente refresco.
- **Omitir `cli command "enable"` antes de `configure terminal` en applets EEM:** Los applets CLI arrancan en modo EXEC usuario (`>`) salvo que se escale a privilegiado o se use `authorization bypass`.
- **Dejar `debug` activos hacia consola serial sin `undebug all`:** Puede saturar la consola a 9600 bps bloqueando el acceso administrativo.

## Checklist antes de avanzar

- [ ] Distingo **SPAN**, **RSPAN** (`remote-span` VLAN) y **ERSPAN** (GRE L3).
- [ ] Configuro **Flexible NetFlow** separando `flow record`, `flow exporter` y `flow monitor`.
- [ ] Uso `debug condition` en producción y limpio siempre con `undebug all`.
- [ ] Creo applets **EEM** con disparadores `track`, `syslog` o `cli` y valido con `show event manager policy registered`.
