---
title: "BGP y eBGP: Arquitectura de Internet, Sistemas Autónomos y Peering"
order: 8
duration: 55
objectives:
  - "Comprender la función del protocolo BGP (Border Gateway Protocol v4) como el protocolo de vector de ruta (Path Vector) del núcleo global de Internet."
  - "Diferenciar entre eBGP (External BGP, Distancia Administrativa 20) e iBGP (Internal BGP, Distancia Administrativa 200), y clasificar los números de Sistema Autónomo (ASN)."
  - "Dominar la máquina de estados de adyacencia BGP sobre el puerto de transporte TCP 179 (Idle, Connect, Active, OpenSent, OpenConfirm, Established)."
  - "Configurar sesiones de peering eBGP mono-homed y dual-homed en Cisco IOS y publicar prefijos mediante el comando network condicionado a la tabla RIB."
  - "Analizar el mecanismo de prevención de bucles del atributo AS-Path y la jerarquía de selección de mejor camino (Best Path Algorithm)."
examTopics: ["3.5", "3.5.a"]
lab: "lab-28-ebgp-multihoming-isp"
quiz:
  - q: "¿Cuál es el puerto de la capa de transporte y el protocolo utilizado por BGP para establecer adyacencias entre vecinos?"
    options:
      - "TCP puerto 179"
      - "UDP puerto 520"
      - "Protocolo IP número 88"
      - "Protocolo IP número 89"
    answer: 0
    explain: "A diferencia de OSPF (IP 89) o EIGRP (IP 88), BGP no implementa su propio protocolo de transporte de capa 4, sino que confía en una sesión TCP orientada a conexión sobre el puerto 179."
  - q: "¿Cómo previene eBGP los bucles de enrutamiento al propagar información de prefijos entre Sistemas Autónomos?"
    options:
      - "Si un router recibe una actualización BGP que contiene su propio número de ASN en el atributo AS-Path, descarta la actualización inmediatamente."
      - "Mediante la regla de Split Horizon con envenenamiento en reversa (Poison Reverse)."
      - "Limitando el conteo de saltos a un máximo estricto de 15 Sistemas Autónomos."
      - "Ejecutando el algoritmo Dijkstra para recalcular el árbol de menor costo hacia el origen."
    answer: 0
    explain: "El atributo AS-Path registra la lista ordenada de ASNs atravesados. Si un router detecta su propio ASN dentro del AS-Path recibido de un vecino externo, reconoce que el prefijo ya pasó por su dominio y descarta la ruta para evitar bucles globales."
  - q: "¿Qué condición estricta debe cumplirse en Cisco IOS para que el comando 'network <red> mask <máscara>' dentro del proceso BGP anuncie con éxito un prefijo hacia los vecinos?"
    options:
      - "El prefijo exacto con esa máscara exacta debe existir previamente en la tabla de enrutamiento IP local (RIB)."
      - "La interfaz física asignada a esa subred debe estar configurada obligatoriamente con eBGP multihop."
      - "El router debe tener configurado un vecino iBGP activo en la misma subred."
      - "El protocolo OSPF debe estar corriendo simultáneamente para redistribuir la red."
    answer: 0
    explain: "A diferencia de los protocolos IGP (donde 'network' indica qué interfaces habilitar), en BGP 'network' le ordena al proceso originar el prefijo, requiriendo que la ruta coincida de manera exacta (IP y máscara) en la tabla de enrutamiento (RIB)."
  - q: "Si una sesión BGP se encuentra atascada en el estado 'Active', ¿cuál es la causa más probable?"
    options:
      - "El router local está intentando activamente establecer la sesión TCP, pero no recibe respuesta (problema de conectividad IP, firewall bloqueando TCP 179 o mala configuración de la IP del vecino)."
      - "La sesión BGP ya intercambió todos los prefijos y está en operación óptima."
      - "Los números de AS coinciden cuando debían ser diferentes."
      - "Los paquetes Keepalive se están enviando con una frecuencia superior a 30 segundos."
    answer: 0
    explain: "El estado 'Active' no significa que la sesión esté funcionando; significa que el router está intentando abrir el socket TCP hacia el vecino. Si se queda atascado en Active, suele deberse a que el vecino es inalcanzable, tiene una ACL bloqueando TCP 179 o configuró una IP de neighbor incorrecta."
---

## Para qué sirve este tema

**BGP (Border Gateway Protocol)** es el protocolo que hace funcionar a Internet. Mientras que los protocolos IGP como OSPF o EIGRP están diseñados para operar dentro de una única organización o campus buscando el camino más rápido, BGP es un **protocolo de vector de ruta (Path Vector)** diseñado para interconectar diferentes organizaciones, proveedores de servicios de Internet (ISPs) y centros de datos empresariales mediante políticas de tráfico, soberanía de enrutamiento y escalabilidad a cientos de miles de prefijos.

En el examen **CCNA 200-301**, el foco principal se sitúa en:
1. Conectar una empresa a uno o dos proveedores de Internet (**Single-homed vs Dual-homed eBGP**).
2. Comprender la máquina de estados de adyacencia de BGP.
3. Conocer los atributos esenciales (AS-Path, Next-Hop) y la prevención de bucles.

---

## 1. Sistemas Autónomos y Clasificación BGP

Un **Sistema Autónomo (Autonomous System - AS)** es un conjunto de redes IP administradas bajo una única directiva técnica y de seguridad clara (por ejemplo, una telco, una universidad o una gran corporación).

```text
+-----------------------+                    +-----------------------+
|  ISP Alpha (AS 65100) | <================> |  ISP Beta (AS 65200)  |
+-----------------------+      eBGP Link     +-----------------------+
           ^                                             ^
           | eBGP (AD 20)                                | eBGP (AD 20)
           v                                             v
     +---------------------------------------------------------+
     |                Empresa Cliente (AS 65001)               |
     |                     R1-EDGE Router                      |
     +---------------------------------------------------------+
```

### Rangos de Números de Sistema Autónomo (ASN):
- **ASN de 16 bits (0 a 65,535):**
  - **Públicos:** `1` a `64,495` (Asignados globalmente por IANA/RIRs como LACNIC, ARIN, RIPE).
  - **Privados:** `64,512` a `65,534` (Equivalente a las RFC 1918 de BGP, para uso interno o multihoming con un único ISP).
- **ASN de 32 bits (0 a 4,294,967,295):** Introducidos por el RFC 4893 para expandir el agotamiento de ASNs de 16 bits.

### eBGP vs iBGP:
| Característica | eBGP (External BGP) | iBGP (Internal BGP) |
| :--- | :--- | :--- |
| **Relación de Vecindad** | Entre routers en **diferentes** Sistemas Autónomos. | Entre routers dentro del **mismo** Sistema Autónomo. |
| **Distancia Administrativa (AD)** | **20** (Muy confiable, preferido sobre IGPs locales). | **200** (Menos preferido que cualquier IGP). |
| **TTL Predeterminado en Paquetes IP** | **1** (Requiere conexión directa o `ebgp-multihop`). | **255** (Permite múltiples saltos internos dentro del AS). |
| **Next-Hop de Rutas** | Cambia automáticamente a la IP del router local. | No cambia por defecto (requiere `next-hop-self`). |

---

## 2. Máquina de Estados de BGP (FSM)

Para formar una adyacencia de vecindad BGP (Peering), los routers atraviesan las siguientes etapas:

```text
[ IDLE ]       ---> Proceso inicial. Espera evento de inicio o reintenta tras error.
      |
      v
[ CONNECT ]    ---> Intenta completar el Three-Way Handshake TCP (SYN) en puerto 179.
      |
      +---> [ ACTIVE ] (Si falla el TCP SYN, reintenta activamente la conexión).
      |
      v (TCP establecido exitosamente)
[ OPENSENT ]   ---> Envía mensaje OPEN con ASN, BGP RID, Hold Time y capacidades.
      |
      v (Recibe OPEN válido del vecino y envía KEEPALIVE)
[ OPENCONFIRM] ---> Espera KEEPALIVE de confirmación del vecino.
      |
      v
[ ESTABLISHED] ---> ¡Adyacencia completada! Intercambio de mensajes UPDATE y rutas.
```

---

## 3. Prevención de Bucles y Selección del Mejor Camino

### El Atributo AS-Path:
Cada vez que un prefijo sale de un Sistema Autónomo a través de eBGP, el router emisor **antepone (prepends)** su propio ASN al inicio de la lista del atributo `AS-Path`.
- **Prevención de bucles:** Cuando un router recibe un UPDATE, examina la lista AS-Path. Si su propio número de AS aparece en cualquier posición de la lista, **descarta el prefijo de inmediato**.
- **Criterio métrico:** Entre dos caminos hacia el mismo destino, BGP prefiere aquel que tenga la menor cantidad de ASNs en el `AS-Path` (camino más corto).

### Algoritmo de Selección de Ruta BGP (Cisco Best Path Algorithm):
1. **Weight** más alto (Atributo propietario de Cisco, local al router, escala 0-65535).
2. **Local Preference** más alta (Para todo el AS local, valor por defecto 100).
3. **Ruta originada localmente** (vía comando `network` o `aggregate-address`).
4. **AS-Path** más corto.
5. **Origin Code** más bajo ($IGP < EGP < Incomplete (?)$).
6. **MED (Multi-Exit Discriminator)** más bajo (métrica recibida de un vecino externo).
7. Rutas **eBGP por encima de iBGP**.
8. Menor costo IGP hacia el `Next-Hop`.
9. Ruta más antigua / estable.
10. **BGP Router-ID** más bajo del vecino emisor.

---

## 4. Configuración Práctica en Cisco IOS

### Conexión eBGP hacia ISP:
```cisco
! 1. Iniciar el proceso BGP con el ASN local (Privado 65001)
R1-EDGE(config)# router bgp 65001
 R1-EDGE(config-router)# bgp router-id 1.1.1.1
 
 ! 2. Definir el vecino del ISP con su IP y su ASN remoto
 R1-EDGE(config-router)# neighbor 203.0.113.1 remote-as 65100
 R1-EDGE(config-router)# neighbor 203.0.113.1 description ENLACE-PRIMARIO-ISP-A
 
 ! 3. Publicar el prefijo de la empresa hacia Internet
 ! NOTA: 198.51.100.0/24 DEBE existir en la tabla de rutas (RIB) local
 R1-EDGE(config-router)# network 198.51.100.0 mask 255.255.255.0
 
 ! 4. Optimización de temporizadores (Opcional: Keepalive 10s, Holdtime 30s)
 R1-EDGE(config-router)# neighbor 203.0.113.1 timers 10 30
```

---

## 5. Comandos de Diagnóstico y Verificación

```cisco
! Resumen del estado de vecinos (Verificar columna State/PfxRcd: número = operativo)
R1-EDGE# show ip bgp summary

! Tabla BGP completa (* = válida, > = mejor ruta elegida instalada en la RIB)
R1-EDGE# show ip bgp

! Ver exactamente qué prefijos le estamos publicando a nuestro ISP
R1-EDGE# show ip bgp neighbors 203.0.113.1 advertised-routes

! Ver únicamente las rutas aprendidas por BGP en la tabla de enrutamiento
R1-EDGE# show ip route bgp
```

## Errores comunes

- **Declarar un prefijo con `network` que no coincide exactamente en la RIB**: Si la tabla de enrutamiento tiene `198.51.100.0/25` y `198.51.100.128/25`, el comando `network 198.51.100.0 mask 255.255.255.0` no anunciará nada hasta que exista una ruta exacta `/24` (por ejemplo, una ruta estática resumen a `Null0`).
- **Sesión atascada en `Active`**: Suele indicar que el router intenta abrir TCP puerto `179` pero un firewall/ACL lo bloquea, la IP del `neighbor` es inalcanzable o falta `ebgp-multihop` al hacer peering entre interfaces Loopback.
- **Olvidar `next-hop-self` en topologías con iBGP**: Como iBGP conserva intacto el atributo `Next-Hop` recibido de eBGP, los routers internos no sabrán cómo alcanzar la IP externa del ISP si no se anuncia el enlace WAN o se aplica `next-hop-self`.
- **Anunciar ASNs privados (`64512–65534`) a Internet sin `remove-private-as`**: Los proveedores públicos filtran rutas que contengan ASNs privados en su `AS-Path`.

## Checklist antes de avanzar

- [ ] Distingo cuándo usar eBGP (AD 20, TTL 1) frente a iBGP (AD 200, TTL 255).
- [ ] Trazo las 6 etapas de la máquina de estados BGP hasta llegar a `Established`.
- [ ] Explico cómo el atributo `AS-Path` previene bucles entre Sistemas Autónomos y ordena preferencias.
- [ ] Verifico adyacencias y prefijos anunciados con `show ip bgp summary` y `show ip bgp`.
