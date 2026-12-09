---
title: "CCNA 03 · Manual de Diagnóstico y Troubleshooting (Capa 1 a Capa 7)"
order: 7
category: "Cisco CCNA"
description: "Metodología estructurada Bottom-Up y Divide-and-Conquer para resolver incidencias reales: fallo de enlace físico, VLAN/Trunk, STP, OSPF atascado, NAT, DHCP y ACLs."
readTimeMinutes: 45
---

# Manual Técnico: Troubleshooting Sistemático en Redes Cisco

## 1. Propósito Operativo y Disciplina de Diagnóstico NOC

Cuando una aplicación crítica de negocio queda inaccesible en plena jornada laboral, la diferencia entre resolver el incidente en cuatro minutos o provocar una escalada de varias horas radica en el método. El enfoque improvisado —reiniciar interfaces al azar, borrar ACLs sin validar o cambiar rutas sin entender el flujo real del tráfico— no solo desperdicia tiempo valioso, sino que frecuentemente destruye la evidencia forense del problema e introduce fallos secundarios en producción.

Este manual define un protocolo determinista de ingeniería para Centros de Operaciones de Red (**NOC**) y laboratorios de certificación **CCNA/CCNP**, estructurado desde el nivel físico (**Capa 1**) hasta la capa de aplicación (**Capa 7**), con matrices de síntomas, reglas de decisión basadas en evidencia y playbooks completos para averías de switching, enrutamiento OSPF, DHCP, NAT/PAT y filtrado por ACLs.

---

## 2. Metodologías Estructuradas de Resolución de Fallos

Antes de teclear comandos, el ingeniero debe seleccionar la estrategia de recorrido sobre el modelo OSI acorde con el síntoma reportado y recopilar información básica de alcance (*¿afecta a un solo host, a toda una VLAN o a múltiples sucursales?*).

![Metodología estructurada de troubleshooting NOC desde Capa 1 hasta Capa 7](/illustrations/manuals/ccna-03-troubleshooting-redes-cisco.svg)

### Selección de Metodología por Escenario Operativo

| Metodología | Punto de Partida y Dirección | Cuándo Aplicarla en Producción | Ventaja Principal |
| :--- | :--- | :--- | :--- |
| **Bottom-Up** | Capa 1 Física → Capa 2 → Capa 3 → Capas 4–7 | Tras cambios de cableado, módulos SFP nuevos, puertos apagados o fallos totales de enlace | Garantiza cimentación sólida antes de analizar protocolos complejos |
| **Top-Down** | Capa 7 Aplicación → Capa 4 → Capa 3 → Capa 1 | Cuando el `ping` funciona pero falla HTTPS, DNS, SQL o un servicio concreto | Evita perder tiempo revisando cables o Spanning Tree cuando L1–L3 están sanos |
| **Divide-and-Conquer** | Inicia en **Capa 3** (`ping`, `traceroute`) y decide subir o bajar | Incidentes generales de conectividad entre extremos y exámenes cronometrados | Descarta de inmediato la mitad inferior o superior del stack OSI |
| **Follow-the-Path** | Traza el paquete salto a salto origen → destino | Flujos que atraviesan múltiples routers, VRFs, balanceadores NAT y firewalls | Localiza el dispositivo exacto donde el paquete se descarta o desvía |
| **Compare Configurations** | Comparación diferencial contra un nodo sano o baseline Git | Cuando un equipo dejó de funcionar tras una ventana de mantenimiento | Detecta líneas faltantes o discrepancias sutiles en segundos |

---

## 3. Diagnóstico Capa 1 y Capa 2: Interfaces, VLANs, Troncales y STP

El 60 % de los tickets iniciales en redes de campus tienen su raíz en las capas inferiores. Interpretar con precisión los dos estados devueltos por `show ip interface brief` (`Status` = Capa 1; `Protocol` = Capa 2) evita falsos diagnósticos en Capa 3.

### Matriz de Estados de Interfaz en Cisco IOS

| Estado (`Status / Protocol`) | Significado Interno | Causas Frecuentes y Acción Correctiva |
| :--- | :--- | :--- |
| `administratively down / down` | Deshabilitada por configuración | Ejecuta `no shutdown` en el submodo de interfaz |
| `down / down` | Sin portadora eléctrica u óptica (Fallo L1) | Cable dañado, puerto remoto apagado, SFP incompatible (longitud de onda `LX`/`SX`) o cruce incorrecto |
| `up / down` | Señal física presente, pero falla el framing L2 | Encapsulación distinta (HDLC vs PPP), fallo de keepalives, discrepancia de velocidad/dúplex o subinterfaz sin VLAN padre |
| `up / up (err-disabled)` / `err-disabled` | Bloqueo automático por protección de seguridad | Disparado por **BPDU Guard**, **Port Security**, **UDLD** o **EtherChannel Misconfig**; corrige origen y ejecuta `shutdown` + `no shutdown` (o habilita `errdisable recovery`) |

### Comandos Esenciales de Diagnóstico L1/L2

```cisco
! 1. Identificar puertos bloqueados automáticamente y la causa exacta
show interfaces status err-disabled

! 2. Inspeccionar salud física, errores CRC y desajuste de dúplex
show interfaces GigabitEthernet0/1 | include line protocol|CRC|duplex|input errors|collisions

! 3. Auditar pertenencia de VLANs, estado de troncales, tabla MAC y EtherChannel
show vlan brief
show interfaces trunk
show mac address-table vlan 10
show etherchannel summary
show spanning-tree summary
```

Salida real de diagnóstico L2 ante puerto bloqueado y discrepancia de trunk:

```text
SW1# show interfaces status err-disabled
Port      Name               Status       Reason               Err-disabled Vlans
Gi0/5     PUESTO-PC5         err-disabled bpduguard

SW1# show interfaces trunk
Port        Mode             Encapsulation  Status        Native vlan
Gi0/1       on               802.1q         trunking      99

Port        Vlans allowed on trunk
Gi0/1       10,20,99

Port        Vlans in spanning tree forwarding state and not pruned
Gi0/1       10,99
```

**Lectura experta:** En la salida anterior hay dos hallazgos inmediatos: `Gi0/5` fue bloqueado por **BPDU Guard** (alguien conectó un switch no autorizado en un puerto de usuario), y en `Gi0/1` la VLAN `20` está permitida en el trunk pero **no aparece en estado `forwarding`** (está bloqueada por STP o no existe en la base de datos local `vlan.dat` del switch).

### Checklist de Aislamiento Intra-VLAN entre Dos Switches
1. **Existencia de VLAN:** Confirma con `show vlan brief` que la VLAN está creada y `active` en **todos** los switches del trayecto, incluidos los switches intermedios de tránsito.
2. **Estado del Trunk y Poda VTP:** Revisa `show interfaces trunk` verificando que el puerto está en `trunking`, la VLAN figura en `Vlans allowed on trunk` y en `forwarding state`.
3. **Native VLAN Mismatch:** Ambos extremos del troncal deben compartir la misma `native vlan`. Un desajuste genera mensajes `%CDP-4-NATIVE_VLAN_MISMATCH` y provoca que las tramas sin etiqueta salten entre VLANs distintas.
4. **Consistencia en EtherChannel:** Los puertos miembros deben coincidir en velocidad, dúplex, modo access/trunk, VLAN nativa y VLANs permitidas; de lo contrario `show etherchannel summary` los marcará con `(s)` (*suspended*) o `(I)` (*stand-alone*).

---

## 4. Diagnóstico Capa 3: ARP, Enrutamiento y Adyacencias OSPF Estancadas

Cuando el plano L2 está limpio pero dos subredes no intercambian paquetes, el análisis pasa a la **tabla ARP**, la **tabla de enrutamiento (RIB)** y las máquinas de estado de protocolos dinámicos como **OSPFv2/OSPFv3**.

### Máquina de Estados OSPF (`show ip ospf neighbor`) y Resolución de Bloqueos

| Estado en que se Detiene | Mecánica Interna del Protocolo | Causa Raíz Más Frecuente y Solución |
| :--- | :--- | :--- |
| **Tabla vacía (Sin vecinos)** | No se reciben paquetes Hello (`224.0.0.5`, IP Protocol `89`) | Interfaz en `passive-interface`, ACL bloqueando IP `89`, `Area ID` distinto, subred/máscara incompatible o mismatch de autenticación/timers |
| **`INIT`** | El router local recibe el Hello del vecino, pero su propio `Router-ID` no aparece en la lista de vecinos del Hello recibido | Comunicación unidireccional (fibra RX/TX invertida o ACL bloqueando tráfico en un solo sentido) |
| **`2-WAY`** | Comunicación bidireccional confirmada; elección DR/BDR ejecutada | **Estado normal y saludable** entre dos routers `DROTHER` en Ethernet multiacceso; si uno es DR/BDR y no avanza, verifica enlace o MTU |
| **`EXSTART / EXCHANGE`** | Negociación de Maestro/Esclavo por Router-ID e intercambio de cabeceras DBD (*Database Description*) | **Discrepancia de MTU (`ip mtu`)** entre ambos extremos. Iguala la MTU en ambas interfaces (recomendado) o aplica `ip ospf mtu-ignore` |
| **`LOADING`** | Peticiones LSR sin respuesta LSU completa | Pérdida severa de paquetes en el enlace o corrupción de LSAs por MTU |
| **`FULL`** | Bases de datos LSDB sincronizadas al 100 % | Si aun en `FULL` faltan rutas en `show ip route`, revisa `distribute-list`, **Router-ID duplicado** o área no conectada al Área 0 |

### Comandos de Verificación L3 y Salida Real de Fallo `EXSTART`

```cisco
show ip route
show ip protocols
show ip ospf interface GigabitEthernet0/0
show ip ospf neighbor
show ip arp
traceroute 10.20.30.1 source Loopback0
```

Ejemplo de captura cuando existe discrepancia de MTU en OSPF:

```text
R1# show ip ospf neighbor
Neighbor ID     Pri   State           Dead Time   Address         Interface
2.2.2.2           1   EXSTART/DR      00:00:36    10.0.0.2        GigabitEthernet0/0

*Dec  8 12:14:02.114: %OSPF-5-ADJCHG: Process 1, Nbr 2.2.2.2 on GigabitEthernet0/0 from EXCHANGE to DOWN, Neighbor Down: Too many retransmissions
```

**Solución:** Ejecuta `show interfaces GigabitEthernet0/0 | include MTU` en `R1` y `R2`. Si `R1` tiene `MTU 1500` y `R2` tiene `MTU 1400`, el paquete DBD con bit `MTU` indicado provoca el rechazo continuo hasta agotar las retransmisiones. Igualar `ip mtu 1500` restablece `FULL` instantáneamente.

> **Regla de oro OSPF:** Para formar adyacencia en estado `FULL`, dos routers deben coincidir exactamente en: **Subred/Máscara**, **Area ID**, **Timers Hello/Dead**, **Flag de Área Stub/NSSA**, **Autenticación** y **MTU** (y poseer **Router-ID único**).

---

## 5. Diagnóstico Capa 4–7: Playbooks de DHCP, NAT/PAT, HSRP y ACLs

### Playbook A: Cliente sin Dirección IP por DHCP
1. **Topología Relay:** Si cliente y servidor DHCP residen en VLANs distintas, verifica con `show running-config interface <SVI-CLIENTE>` que existe `ip helper-address <IP-SERVIDOR>` en la **interfaz orientada al cliente** (el mensaje DHCP Discover broadcast `255.255.255.255` nunca atraviesa un router sin Relay).
2. **Disponibilidad de Pool:** Ejecuta `show ip dhcp pool` y `show ip dhcp binding` para descartar agotamiento de direcciones o conflictos IP (`show ip dhcp conflict`).
3. **Bloqueo por DHCP Snooping:** En el switch de acceso, ejecuta `show ip dhcp snooping`. Si el uplink hacia el router/servidor DHCP no tiene `ip dhcp snooping trust`, el switch descartará todos los mensajes `DHCPOFFER` y `DHCPACK` entrantes.

### Playbook B: NAT / PAT no Traduce Tráfico Saliente

```cisco
show ip nat translations
show ip nat statistics
show access-lists
```

1. **Roles Inside/Outside:** Confirma en `show ip nat statistics` que la interfaz LAN está marcada como `inside` y la interfaz WAN como `outside`.
2. **Coincidencia de ACL:** Revisa la ACL vinculada a `ip nat inside source list <ACL> ...` asegurándote de que la máscara wildcard cubre exactamente la subred cliente y que no existen sentencias `deny` previas bloqueando el segmento.
3. **Orden de Operaciones IOS:** En tráfico *inside-to-outside*, Cisco IOS realiza **primero el enrutamiento (`RIB/FIB`)** y **después** aplica la traducción NAT. Si el router no posee una ruta válida (por ejemplo, falta `ip route 0.0.0.0 0.0.0.0 ...`), el paquete se descarta antes de crear ninguna entrada en `show ip nat translations`.

### Playbook C: Fallos Silenciosos en ACLs y Acceso SSH
- Toda ACL en Cisco IOS finaliza con un **`deny ip any any` implícito**. Si creas una ACL que únicamente contiene sentencias `deny` sin un `permit` explícito al final, bloqueará el 100 % del tráfico en esa dirección.
- Verifica los contadores de aciertos (*matches*) con `show access-lists`: si las líneas muestran `(0 matches)` mientras pruebas tráfico, confirma si la ACL está aplicada en la interfaz y sentido correcto (`in` vs `out`) mediante `show ip interface <intf>`.
- Si falla SSH hacia la gestión del router, valida `show ip ssh` (debe confirmar versión `2.0` y llaves RSA >= 2048 bits), `access-class` en `line vty` y que la ruta de retorno hacia la IP del administrador existe.

---

## 6. Caso Clínico Resuelto Paso a Paso: Caída Parcial de Aplicaciones Corporativas

**Reporte del usuario:** *"Desde las 09:15, los usuarios de la VLAN 20 (`192.168.20.0/24`) en el edificio B navegan a servidores internos del edificio A, pero no tienen acceso a Internet ni responden al gateway desde el servidor de aplicaciones."*

**Ejecución metódica (*Divide-and-Conquer*):**
1. **Capa 3 en PC de VLAN 20:** `ipconfig` muestra IP `192.168.20.45/24`, Gateway `192.168.20.1`, DNS `8.8.8.8`. El `ping 192.168.20.1` funciona, pero `ping 8.8.8.8` falla con *Request timed out*.
2. **Verificación en Router de Borde (`R-EDGE`):** `show ip nat translations` no muestra ninguna entrada para la red `192.168.20.0/24`, aunque sí traduce tráfico de la VLAN 10 (`192.168.10.0/24`).
3. **Inspección de ACL NAT:** `show access-lists ACL-NAT` revela:
   - `10 permit 192.168.10.0, wildcard bits 0.0.0.255 (4821 matches)`
   - No existe ninguna regla para `192.168.20.0/24`.
4. **¿Por qué sí llegaban a servidores internos del edificio A?** Porque el tráfico corporativo interno se enruta por OSPF sin pasar por NAT (`inside` a `inside` o subinterfaz corporativa). Solo el tráfico hacia `outside` requiere traducción PAT.
5. **Remediación:** Añadir `permit 192.168.20.0 0.0.0.255` en `ACL-NAT`, probar `ping 8.8.8.8` desde VLAN 20 y confirmar las nuevas entradas TCP/ICMP en `show ip nat translations`.

---

## 7. Errores Comunes y Troubleshooting en Producción

1. **Ejecutar `debug all` en un router en producción:** Satura la CPU al 100 % enviando cada paquete al plano de control (*Process Switching*) y bloqueando la consola. Usa siempre `debug` acotado por ACL (ej. `debug ip packet detail <ACL>`) y ejecuta `undebug all` (`u all`) inmediatamente después.
2. **Probar conectividad con `ping` sin especificar la interfaz origen (`source`):** Por defecto, un router usa como IP origen la de la interfaz de salida hacia el destino, lo que no valida si la subred LAN tiene ruta de vuelta o está permitida en NAT/ACLs. Usa siempre `ping <destino> source <interfaz-LAN>`.
3. **Ignorar el enrutamiento asimétrico ante firewalls stateful:** Si el paquete de ida sale por `R1` (Firewall A) y el retorno entra por `R2` (Firewall B), el Firewall B descartará el paquete al no tener sesión en su tabla de estado.
4. **Limpiar la tabla ARP o NAT a ciegas:** Ejecutar `clear ip nat translation *` en horas pico desconecta sesiones activas de voz y SSH de toda la empresa sin resolver la causa raíz.

---

## 8. Checklist de Dominio y Verificación Rápida

- [ ] Selecciono correctamente entre *Bottom-Up*, *Top-Down*, *Divide-and-Conquer* y *Follow-the-Path* según el síntoma.
- [ ] Distingo exactamente `administratively down`, `down/down`, `up/down` y `err-disabled` en `show ip interface brief`.
- [ ] Verifico existencia de VLAN, `trunking`, `native vlan` y estados `FWD`/`BLK` antes de culpar a Capa 3.
- [ ] Identifico las causas exactas cuando OSPF se detiene en `INIT`, `2-WAY` o `EXSTART/EXCHANGE`.
- [ ] Audito DHCP (`helper-address`, `snooping trust`), NAT (orden de operaciones e interfaces `inside`/`outside`) y ACLs (`deny any` implícito).
