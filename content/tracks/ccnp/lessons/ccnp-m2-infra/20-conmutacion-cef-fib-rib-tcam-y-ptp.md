---
title: "Conmutación CEF (FIB, Adjacency, RIB, CAM/TCAM) y Sincronización PTP IEEE 1588"
order: 20
duration: 45
objectives:
  - "Explicar los planos de reenvío en routers Cisco (Process Switching, Fast Switching y Cisco Express Forwarding) junto con RIB, FIB y Adjacency Table."
  - "Diferenciar la arquitectura de memoria CAM (búsqueda binaria exacta para MACs) frente a TCAM (búsqueda ternaria en paralelo para ACLs y QoS)."
  - "Comparar la precisión y perfiles operativos de PTP (IEEE 1588v2) frente a NTP en redes financieras, industriales y de telecomunicaciones."
examTopics: ["ENCOR-1.6", "ENCOR-3.4.a"]
lab: "ccnp-53-cef-pbr-ptp-y-bgp-flowspec-rtbh"
quiz:
  - q: "En un router Cisco ejecutando CEF, ¿qué componente almacena las direcciones MAC de siguiente salto ya precalculadas (encapsulación Layer 2 completa) para reenviar paquetes a velocidad de línea?"
    options:
      - "La tabla RIB (Routing Information Base) únicamente."
      - "La Adjacency Table generada a partir de ARP/ND."
      - "La tabla CAM de Spanning Tree."
      - "El demonio NTP de plano de control."
    answer: 1
    explain: "CEF separa el cálculo de prefijos en la FIB (copiada desde la RIB) del rearmado de cabeceras L2 almacenado en la Adjacency Table."
  - q: "¿Qué ventaja fundamental ofrece la memoria TCAM respecto a la memoria CAM tradicional en switches multicapa Catalyst?"
    options:
      - "TCAM solo almacena direcciones MAC sin máscara."
      - "TCAM evalúa en un único ciclo de reloj coincidencias parciales con valores 0, 1 y Don't Care (X) para ACLs, rutas LPM y QoS."
      - "TCAM es más barata y consume menos energía que la DRAM."
      - "TCAM reemplaza por completo el plano de control OSPF y BGP."
    answer: 1
    explain: "CAM exige coincidencia exacta de 48 bits (tabla MAC), mientras TCAM permite máscaras y comodines (Don't Care) evaluando todas las entradas ACL/QoS en paralelo en un ciclo."
  - q: "¿Qué entrada especial de la Adjacency Table en CEF indica que el router debe generar un mensaje ARP/ND o enviar el paquete al procesador de CPU (punt)?"
    options:
      - "Glean adjacency o Punt adjacency."
      - "Drop adjacency exclusivamente."
      - "Virtual Link adjacency."
      - "BGP Route Reflector adjacency."
    answer: 0
    explain: "Una entrada Glean señala que el prefijo está directamente conectado pero aún falta resolver ARP del host destino; Punt envía el paquete al plano de control."
  - q: "¿Por qué PTP (IEEE 1588v2) alcanza precisión de sub-microsegundos frente a los milisegundos de NTP?"
    options:
      - "Porque utiliza TCP puerto 443 con TLS 1.3."
      - "Porque estampa marcas de tiempo en hardware (ASIC/PHY) compensando el retardo de cada salto mediante Boundary Clocks o Transparent Clocks."
      - "Porque solo funciona sobre enlaces seriales sin IP."
      - "Porque elimina la necesidad de un Grandmaster Clock."
    answer: 1
    explain: "PTP realiza hardware timestamping en las interfaces físicas y mide la asimetría/latencia por salto mediante relojes Boundary (BC) o Transparent (TC)."
---
## Para qué sirve este tema

Un ingeniero **CCNP ENCOR (`350-401`, temas `1.6` y `3.4.a`)** no puede limitar su diagnóstico a mirar la tabla de rutas (`show ip route`). En plataformas empresariales y de núcleo, un paquete puede tener ruta válida en la **RIB** y aun así descartarse o degradar la CPU si está mal programado en el plano de datos **CEF**, si agota la memoria **TCAM** de un switch Catalyst, o si las colas de un sistema distribuido pierden sincronía temporal por debajo del milisegundo. Comprender **RIB/FIB/Adjacency**, **CAM/TCAM** y **PTP (IEEE 1588)** permite resolver cuellos de botella de hardware y latencia determinista.

## Evolución del reenvío en Cisco IOS / IOS-XE: Process, Fast y CEF

Históricamente existieron tres mecanismos de reenvío de paquetes en routers Cisco:
1. **Process Switching:** Cada paquete es interceptado por la CPU principal, que consulta la tabla de rutas (`RIB`), resuelve ARP y construye la cabecera Layer 2 manualmente. Provoca latencia elevada y saturación de CPU.
2. **Fast Switching (Route Cache):** El primer paquete de un flujo va a la CPU y crea una entrada en caché rápida para los paquetes subsecuentes hacia ese mismo destino. Falla ante cambios frecuentes de tráfico (ataques DDoS o miles de flujos efímeros) que vacían la caché continuamente.
3. **CEF (*Cisco Express Forwarding*):** Es el estándar moderno por defecto en todos los routers y switches L3 Cisco. **CEF es proactivo y sin estado por flujo**: construye por adelantado sus estructuras en el plano de datos apenas cambia la topología en el plano de control.

| Mecanismo | Consulta por paquete | Tolerancia a ráfagas / flujos nuevos | Uso de CPU principal |
| :--- | :--- | :--- | :--- |
| **Process Switching** | RIB + ARP en CPU para **todos** los paquetes | Muy baja (colapsa la CPU) | Crítico (100% software) |
| **Fast Switching** | Primer paquete en CPU; resto en caché de flujos | Baja (cache miss constante bajo escaneo) | Medio |
| **CEF (Hardware/dCEF)** | Lookup LPM determinista en **FIB** + **Adjacency Table** | Máxima (velocidad de línea / ASIC) | Mínimo (solo *punts* y control) |

## Arquitectura CEF: RIB, FIB y Adjacency Table

CEF separa el plano de datos en dos tablas sincronizadas desde el plano de control:

- **RIB (*Routing Information Base*):** Vive en el plano de control (`show ip route`). Consolida las mejores rutas de OSPF, BGP, EIGRP o estáticas según Distancia Administrativa y métrica. No reenvía paquetes directamente.
- **FIB (*Forwarding Information Base*):** Réplica optimizada en árbol (*mtrie*) de la RIB diseñada para búsquedas rápidas de prefijo más largo (**LPM**) en el plano de datos (`show ip cef`). Cada entrada apunta directamente a una adyacencia de salida o a una entrada especial (`receive` para IPs locales, `drop` para Null0/RTBH, `attached` para subredes conectadas).
- **Adjacency Table:** Almacena las cabeceras de Capa 2 pre-ensambladas (MAC origen/destino, EtherType, etiqueta VLAN/MPLS) derivadas de ARP/ND (`show adjacency detail`). Tipos clave de adyacencias especiales:
  - **`Glean`:** Subred conectada directamente donde falta resolver la MAC de un host específico (envía ARP).
  - **`Punt`:** Tráfico que el ASIC no puede conmutar en hardware (ej. paquetes con opciones IP, TTL=1, ARP, protocolos de routing o ICMP redirect) y sube a CPU.
  - **`Drop` / `Discard`:** Paquetes descartados al instante en hardware sin consumir CPU (fundamental en **RTBH** y ACLs de hardware).

```text
! Verificación de FIB y Adjacency Table en Cisco IOS / IOS-XE
R1# show ip cef 10.20.0.0 255.255.255.0 detail
10.20.0.0/24, epoch 0, flags [rib defined all labels]
  nexthop 192.168.12.2 GigabitEthernet0/0
R1# show adjacency GigabitEthernet0/0 detail
IP GigabitEthernet0/0 192.168.12.2(9)
   0 packets, 0 bytes
   epoch 0, sourced in sev-epoch 1
   Encap length 14
   FA163E4A1202FA163E1101010800
!
! Verificar que CEF está activo globalmente y detectar tráfico que cae a CPU (punt)
R1# show ip cef summary
R1# show cef not-cef-switched
```

## Memoria CAM vs. TCAM en Switches Multicapa

En switches Catalyst y Nexus de hardware ASIC, las tablas de reenvío se implementan sobre silicio especializado:

- **CAM (*Content Addressable Memory*):** Memoria binaria (`0` o `1`) de coincidencia **exacta**. Recibe una dirección MAC destino de 48 bits + VLAN ID y en un solo ciclo devuelve el puerto físico de salida. Si cambia la máscara o hace falta evaluar rangos de puertos TCP, CAM no sirve.
- **TCAM (*Ternary Content Addressable Memory*):** Memoria ternaria donde cada bit almacena **`0`**, **`1`** o **`X` (*Don't Care*)**, representada mediante pares **Value / Mask / Result (VMR)**. Permite evaluar en **un único ciclo de reloj y en paralelo** todas las entradas de una ACL extendida, políticas PBR, QoS MQC o prefijos LPM IPv4/IPv6 sin importar cuántas reglas tenga la lista. Se monitorea en Catalyst con `show platform tcam utilization` o `show sdm prefer` para evitar desbordamientos que degradan el reenvío a software.

## Sincronización Temporal: PTP (IEEE 1588v2) vs. NTP

Mientras **NTP** opera en capa de aplicación (UDP `123`) ofreciendo precisiones típicas de **1 a 10 milisegundos** en LAN, aplicaciones como *High-Frequency Trading* financiero, subestaciones eléctricas IEC 61850, broadcast multimedia SMPTE y redes **5G TDD / Fronthaul** requieren sincronización de fase y frecuencia por debajo del **microsegundo (< 1 µs)**.

**PTP (*Precision Time Protocol*, IEEE 1588v2)** logra esta precisión mediante **marcado de tiempo en hardware (*Hardware Timestamping*)** dentro de la PHY o ASIC de la interfaz, eliminando el *jitter* del sistema operativo:

- **Grandmaster Clock (GM):** Fuente maestra de tiempo (habitualmente enlazada a GNSS/GPS).
- **Boundary Clock (BC):** Switch/router con múltiples puertos que actúa como esclavo en un puerto hacia el GM y como maestro en sus puertos descendentes, regenerando mensajes PTP y aislando dominios.
- **Transparent Clock (TC):** Dispositivo intermedio que **no** termina la sesión PTP, sino que mide exactamente cuánto tiempo permaneció el paquete dentro de su cola de conmutación (*Residence Time*) y suma ese valor al campo **`correctionField`** de la cabecera PTP.
- **Perfiles PTP habituales:** **Default Profile (IEEE 1588-2008)**, **G.8275.1** (telecomunicaciones con PTP L2 multicast hop-by-hop) y **AES67 / SMPTE ST 2059**.

```text
! Ejemplo básico de activación PTP en Cisco IOS-XE / Catalyst
ptp mode boundary domain 24
ptp priority1 128
ptp priority2 128
!
interface GigabitEthernet1/0/1
 ptp enable
!
Switch# show ptp clock
Switch# show ptp port GigabitEthernet1/0/1
```

## Errores comunes

- **Desactivar CEF (`no ip cef`) en producción para "depurar":** fuerza todo el tráfico a *Process Switching*, disparando la CPU al 100% y rompiendo funciones dependientes como MPLS, NBAR, PBR acelerado y NetFlow.
- **Agotar el espacio TCAM por ACLs o rutas IPv6 mal dimensionadas:** cuando la TCAM se llena en un switch Catalyst (`SDM template` inadecuado), los paquetes nuevos caen a CPU (*software switching*) causando pérdida masiva de paquetes.
- **Esperar precisión sub-microsegundo con PTP atravesando switches no compatibles (non-PTP aware):** la variación aleatoria de colas (*PDV — Packet Delay Variation*) en switches convencionales arruina la sincronización si no hay *Boundary Clocks* o *Transparent Clocks* en el trayecto.
- **Confundir `show ip route` (RIB) con `show ip cef` (FIB):** en problemas de balanceo ECMP o rutas hacia `Null0`, inspeccionar la FIB confirma el siguiente salto real usado por el plano de datos.

## Checklist antes de avanzar

- [ ] Diferencio Process Switching, Fast Switching y CEF describiendo RIB, FIB y Adjacency Table (`Glean`, `Punt`, `Drop`).
- [ ] Explico por qué CAM resuelve MACs por coincidencia exacta mientras TCAM evalúa ACLs, QoS y LPM con valores ternarios (`0`, `1`, `X`).
- [ ] Verifico estado de CEF y adyacencias con `show ip cef`, `show adjacency detail` y `show cef not-cef-switched`.
- [ ] Contrasto NTP frente a PTP (IEEE 1588v2) identificando los roles Grandmaster, Boundary Clock y Transparent Clock.
