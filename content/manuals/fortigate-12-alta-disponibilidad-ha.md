---
title: "FortiGate 12 · Alta Disponibilidad (HA - FGCP Active-Passive y Active-Active)"
order: 21
category: "Fortinet FortiGate"
description: "Diseño de clústeres HA con Fortinet Gateway Clustering Protocol (FGCP): elección de Primary, puertos heartbeat, session pickup, override y monitoreo de enlaces."
readTimeMinutes: 45
---

# Manual Técnico: Alta Disponibilidad (HA - FGCP) en FortiGate

En cualquier arquitectura empresarial de perímetro o centro de datos, un único firewall representa un punto único de fallo (*Single Point of Failure*). La alta disponibilidad (**HA**) nativa de FortiOS mediante **FGCP (*FortiGate Clustering Protocol*)** permite agrupar de dos hasta cuatro equipos FortiGate idénticos en un clúster lógico unificado que opera ante la red como un solo dispositivo virtual. Cuando ocurre un fallo de hardware, corte eléctrico, caída de enlace físico monitoreado o actualización de firmware, el clúster transfiere el control del tráfico en menos de 1 a 2 segundos, preservando las tablas de sesiones activas, túneles IPsec y vecindades de enrutamiento dinámico sin intervención humana.

---

## 1. Arquitectura FGCP: Active-Passive vs Active-Active y Comunicaciones Internas

![Clúster FGCP High Availability Active-Passive y Active-Active con Session Pick-up](/illustrations/manuals/fortigate-12-alta-disponibilidad-ha.svg)

El protocolo FGCP separa estrictamente el plano de control/sincronización del plano de datos de usuario. Todas las interfaces de datos conectadas a switches externos comparten **direcciones MAC virtuales** generadas determinísticamente por el clúster según el `group-id` y el índice de VDOM (`00:09:0f:09:<group_id_hex>:<port_index>`). De este modo, los routers y switches adyacentes solo ven una puerta de enlace con una única IP y una única MAC virtual.

| Modo HA (`set mode`) | Comportamiento del Plano de Datos | Carga de Inspección UTM / Proxy | Ventajas y Escenario Recomendado |
| :--- | :--- | :--- | :--- |
| **Active-Passive (`a-p`)** *(Estándar recomendado)* | Únicamente el nodo **Primary** procesa paquetes entrantes y salientes; los **Secondary** permanecen en espera caliente recibiendo réplicas continuas | 100 % en el Primary (el Secondary mantiene sincronizadas sesiones y estado) | Máxima estabilidad operacional, troubleshooting determinista y garantía absoluta de que un solo nodo soporta el 100 % del tráfico durante un fallo |
| **Active-Active (`a-a`)** | El **Primary** sigue recibiendo **todas** las tramas L2/L3 iniciales (MAC virtual solo vive en el Primary); distribuye hacia los Secondary **únicamente sesiones que requieren inspección proxy/AV/IPS intensiva** | Balanceada entre Primary y Secondary mediante algoritmos de peso de carga | Útil únicamente cuando el cuello de botella real es CPU por inspección proxy/SSL pesada; no duplica throughput puro L3 ni puertos físicos |

### Requisitos Obligatorios e Innegociables para Formar Clúster FGCP

1. **Hardware y Firmware Idénticos:** Ambos nodos deben ser exactamente el mismo modelo de hardware (por ejemplo, dos `FortiGate-100F`, nunca un `100F` con un `101F` si difiere el almacenamiento cuando se exige compatibilidad estricta, y misma versión/build de FortiOS). Si existen discos SSD internos, ambos deben tener disco funcional; si los equipos usan modelos VM, deben igualar vCPU y RAM asignadas.
2. **Licenciamiento Homogéneo:** Todos los miembros del clúster deben contar con contratos FortiCare y paquetes FortiGuard equivalentes. Si el Secondary carece de licencia IPS o Web Filter, el clúster degrada o restringe las actualizaciones al nivel del nodo menos licenciado.
3. **Enlaces Heartbeat Dedicados (`hbdev`):** Deben configurarse al menos **dos interfaces físicas dedicadas** conectadas preferiblemente de forma directa punto a punto (cable directo entre nodo A y nodo B) para evitar *Split-Brain*. FGCP utiliza tramas Ethernet propietarias sin cabecera IP con **Ethertype `0x8890`** para control/latidos y **Ethertype `0x8891`** para sincronización masiva de sesiones y configuración.
4. **Aislamiento de Red de Heartbeat:** Si por distancia física (por ejemplo, salas técnicas distintas en un edificio) los enlaces `hbdev` atraviesan switches intermedios, cada puerto heartbeat debe viajar por una **VLAN L2 aislada dedicada**, sin STP bloqueando ni filtros de tramas propietarias, manteniendo diferente prioridad entre ambos enlaces (`port7 50` y `port8 100`, o iguales según diseño).

---

## 2. Mecánica Interna: Algoritmo de Elección del Nodo Primary y *Split-Brain*

El algoritmo de elección del nodo **Primary** (*Master Election*) en FGCP se evalúa cada vez que arranca el clúster, se conecta un nuevo nodo o cambia el estado de una interfaz monitoreada. El orden de evaluación es rígido e inalterable:

```text
1. Mayor número de interfaces monitoreadas (set monitor) en estado UP
         |  (En caso de empate exacto)
2. Si override = DISABLE (valor por defecto):
      Comparar HA Uptime: gana el nodo cuyo HA Uptime supere al otro en >= 5 minutos (300 s).
      Si la diferencia de Uptime es < 5 minutos -> Empate, pasa al paso 3.
   Si override = ENABLE:
      OMITE la comparación de HA Uptime y salta directamente al paso 3.
         |  (En caso de empate)
3. Mayor Priority configurada (rango 0–255; valor por defecto = 128)
         |  (En caso de empate)
4. Mayor Número de Serie del equipo (comparación alfanumérica del Serial Number)
```

### El Rol Crítico de `set override` y `ha-uptime`

De fábrica, FortiOS establece **`set override disable`**. Esto es intencional y protege la estabilidad de producción: imagina que el nodo A (Primary, prioridad 200) sufre un corte de energía en su fuente y el nodo B (prioridad 100) asume el rol Primary sin pérdidas de servicio. Quince minutos después regresa la electricidad al nodo A y termina de arrancar. Con `override disable`, el nodo B posee mayor `ha-uptime` (más de 5 minutos por encima del nodo A recién encendido), de modo que el nodo B **conserva** el rol Primary y no provoca un segundo failover innecesario mientras el usuario trabaja.

Por el contrario, si habilitas `set override enable`, el nodo A retomará el rol Primary tan pronto como levante sus interfaces monitoreadas y sincronice su configuración, ocasionando una segunda conmutación. Solo debes habilitar `override enable` si el diseño de tu centro de datos exige determinismo estricto (por ejemplo, porque el nodo A está conectado al core óptico principal con menor latencia y el nodo B es un chasis de contingencia).

### Prevención y Recuperación ante *Split-Brain*

Si todos los enlaces `hbdev` se desconectan simultáneamente mientras ambos equipos permanecen encendidos y conectados a los switches de datos, cada nodo asumirá que el otro murió y ambos se autoproclamarán **Primary** usando exactamente la **misma dirección MAC virtual** y las **mismas IP**. El switch colapsará oscilando las entradas de su tabla CAM entre dos puertos físicos. Por ello, es obligatorio usar mínimo **dos puertos `hbdev` en rutas físicas independientes** y considerar configurar un enlace secundario de gestión o *hbdev* redundante con prioridad diferenciada.

---

## 3. Sincronización de Estado, *Session Pickup* y Conmutación L2 (GARP)

El demonio **`hasync`** gestiona la replicación continua en dos planos:

- **Sincronización de Configuración (`csum`):** Cada cambio en CLI/GUI actualiza la base de datos de configuración del Primary y dispara una replicación incremental por `hbdev` hacia el Secondary. Ambos nodos calculan periódicamente hashes MD5 por VDOM y globales (`diagnose sys ha checksum cluster`). Si existe discrepancia, el nodo Secondary solicita sincronización completa.
- **Sincronización de Tabla de Sesiones (`session-pickup`):** Con `set session-pickup enable`, el Primary envía actualizaciones de estado de sesiones TCP establecidas hacia el Secondary. Conviene recordar que las sesiones TCP efímeras (menores a 3 segundos) no se replican inmediatamente salvo que habilites `set session-pickup-delay enable` (aunque por defecto replica las de mayor duración para ahorrar ancho de banda de heartbeat). Para tráfico sin conexión como llamadas VoIP UDP, DNS o túneles ICMP, debes añadir **`set session-pickup-connectionless enable`**.
- **Conmutación en Capa 2 (GARP) y Capa 3 (Enrutamiento):** En el instante en que el Secondary asciende a Primary, envía ráfagas de paquetes **Gratuitous ARP (GARP)** (`set arps 5`, `set arps-interval 8`) desde todas sus interfaces de datos anunciando la MAC virtual en su puerto físico de switch. Si los puertos del switch Cisco/Aruba/HPE no tienen **PortFast / Edge Port** habilitado o tienen protección agresiva contra *MAC flapping*, el tráfico tardará hasta 30 segundos en restablecerse tras un failover que en el firewall tomó menos de 1 segundo.
- **Failover de Enrutamiento Dinámico (`route-ttl` / Graceful Restart):** Para OSPF y BGP, habilita *Graceful Restart* y configura `set route-ttl` (por defecto 10 segundos) y `set route-wait` (0 segundos) en `config system ha` para evitar que los routers vecinos derriben adyacencias mientras el nuevo Primary sincroniza su RIB/FIB.

### Parámetros Críticos de FGCP y Tiempos de Detección

| Parámetro FGCP (`config system ha`) | Valor por Defecto | Función Técnica | Recomendación en Producción |
| :--- | :--- | :--- | :--- |
| **`hb-interval` / `hb-lost-threshold`** | `2` (200 ms) / `6` | Frecuencia de envío de latidos `0x8890` y número de pérdidas consecutivas para declarar nodo caído (`200 ms x 6 = 1.2 s`) | Mantener defecto en enlaces LAN/punto a punto; aumentar ligeramente si `hbdev` atraviesa enlaces WAN/metro |
| **`session-pickup`** | `disable` | Replica la tabla de sesiones TCP establecidas hacia los nodos Secondary | **`enable`** obligatorio en cualquier clúster productivo para evitar cortes de sesiones |
| **`session-pickup-connectionless`** | `disable` | Extiende la replicación de sesiones hacia flujos UDP e ICMP (VoIP, DNS, túneles) | **`enable`** si el perímetro cursa telefonía IP, videoconferencia o tráfico UDP crítico |
| **`override`** | `disable` | Decide si el equipo con mayor `priority` recupera el rol Primary tras recuperarse de un fallo | **`disable`** (evita doble conmutación); usar `enable` solo bajo requisito estricto de topología |
| **`link-failed-signal`** | `disable` | Apaga brevemente (1 s) todas las interfaces de datos del Primary caído al perder un puerto monitoreado | **`enable`** cuando los switches adyacentes tardan en purgar tablas MAC o utilizan LACP |
| **`ha-mgmt-status`** | `disable` | Separa una o más interfaces de gestión dedicadas fuera de la sincronización IP del clúster | **`enable`** para administrar, monitorear por SNMP y actualizar cada miembro de forma independiente |

---

## 4. Configuración Completa en CLI de Clúster FGCP Endurecido

La siguiente configuración aplica a los nodos **Nodo-A (Primary nominal)** y **Nodo-B (Secondary)** para un clúster Active-Passive con dos enlaces heartbeat dedicados, monitoreo de enlaces WAN y LAN, respaldo mediante Ping Server hacia el gateway ISP, sincronización completa de sesiones y gestión dedicada fuera de banda (`ha-mgmt-interfaces`).

```fortigate
# =========================================================================
# CONFIGURACIÓN EN NODO A (PRIMARY NOMINAL)
# =========================================================================
config system ha
    set group-id 12
    set group-name "CLU_DC_PERIMETRO"
    set mode a-p
    set password "ClaveClusterFGCP#2026!"
    # Dos puertos dedicados punto a punto; mismo peso/prioridad para balancear heartbeats
    set hbdev "port7" 50 "port8" 50
    set hb-interval 2
    set hb-lost-threshold 6
    # Sincronización de sesiones TCP, UDP/ICMP y túneles IPsec/SSL
    set session-pickup enable
    set session-pickup-connectionless enable
    set session-pickup-nat enable
    # Elección y estabilidad: Primary nominal con prioridad 200 y override deshabilitado
    set priority 200
    set override disable
    # Monitoreo de interfaces críticas: si port1 o port2 caen en Nodo A, fuerza failover
    set monitor "port1" "port2" "port3"
    # Link Failure Signal: apaga brevemente puertos si cae link monitoreado para acelerar convergencia en switches
    set link-failed-signal enable
    # Monitoreo L3 opcional si el enlace físico sigue UP pero el ISP dejó de responder
    set pingserver-monitor-interface "port1"
    set pingserver-failover-threshold 5
    set pingserver-flip-timeout 60
    # Actualización de firmware sin corte de servicio (habilitado por defecto)
    set uninterruptible-upgrade enable
    # Interfaz dedicada de administración fuera de banda (cada nodo conserva su IP única en mgmt)
    set ha-mgmt-status enable
    config ha-mgmt-interfaces
        edit 1
            set interface "mgmt"
            set dst 0.0.0.0 0.0.0.0
            set gateway 10.255.10.1
        next
    end
end

# En el NODO B, aplica exactamente los mismos parámetros cambiando únicamente:
#   set priority 100
#   y una IP administrativa distinta en su interfaz "mgmt" (ej. 10.255.10.12/24 vs .11/24)
```

> **Advertencia sobre `pingserver-monitor-interface`:** Si utilizas `pingserver-monitor-interface`, debes definir previamente un `config system link-monitor` sobre `port1` apuntando al gateway del ISP o a dos IPs confiables. Si ambos nodos están conectados al mismo switch WAN y el ISP cae por completo para los dos, evita crear un bucle de *failover* continuo entre Nodo A y Nodo B configurando `pingserver-flip-timeout 60` (espera mínimo 60 minutos antes de volver a bascular por fallo de pingserver).

---

## 5. Verificación Operativa, *Uninterruptible Upgrade* y Gestión Remota

### Flujo de Actualización Sin Corte (`uninterruptible-upgrade`)

1. Subes la imagen `.out` al nodo **Primary** desde GUI o mediante TFTP/SCP (`execute restore image`).
2. El Primary transfiere automáticamente el firmware al **Secondary** por los puertos heartbeat.
3. El Secondary se actualiza y reinicia manteniendo el Primary sirviendo el 100 % del tráfico sin interrupción.
4. Cuando el Secondary arranca con el nuevo firmware y sincroniza la tabla de sesiones, el Primary cede el rol mediante un failover limpio (GARP).
5. El antiguo Primary se actualiza, reinicia y se reincorpora como Secondary (con `override disable`) o retoma el liderazgo (si `override enable`).

### Comandos de Diagnóstico y Salidas Reales

```fortigate
# 1. Consultar estado global del clúster, uptime, roles y salud de recursos
FGT-DC-A # get system ha status
HA Health Status: OK
Model: FortiGate-100F
Mode: HA A-P
Group Name: CLU_DC_PERIMETRO
Group ID: 12
Debug: 0
Cluster Uptime: 48 days 14:22:09
Cluster state change time: 2026-10-21 03:11:45
Primary selected using:
    <2026/10/21 03:11:45> FG100FTK21001234 is selected as the primary because it has the largest value of override priority.
Primary   : FGT-DC-A        , FG100FTK21001234, HA cluster index = 0
Secondary : FGT-DC-B        , FG100FTK21005678, HA cluster index = 1
number of vcluster: 1
vcluster 1: work 169.254.0.1
Primary: FG100FTK21001234, operating cluster index = 0
Secondary: FG100FTK21005678, operating cluster index = 1

# 2. Validar sincronización exacta de configuración entre ambos nodos
FGT-DC-A # diagnose sys ha checksum cluster
================== FG100FTK21001234 ==================
is_manage_primary()=1, is_root_primary()=1
debugzone
global: 4b 2a 91 0e 12 7c 44 f0 88 a1 33 5b 19 02 d4 71
root:   e8 11 5c 99 a0 3f 22 48 7b 10 66 c4 8d 90 12 5a
all:    f2 77 18 3a 5e 09 8c 14 21 d3 40 a7 65 88 b1 0c

================== FG100FTK21005678 ==================
is_manage_primary()=0, is_root_primary()=0
debugzone
global: 4b 2a 91 0e 12 7c 44 f0 88 a1 33 5b 19 02 d4 71
root:   e8 11 5c 99 a0 3f 22 48 7b 10 66 c4 8d 90 12 5a
all:    f2 77 18 3a 5e 09 8c 14 21 d3 40 a7 65 88 b1 0c

# 3. Acceder por consola al Secondary desde el Primary (sin conectar cable serial)
FGT-DC-A # execute ha manage 1 admin
Warning: Permanently added '169.254.0.2' (ED25519) to the list of known hosts.
FGT-DC-B #

# 4. Forzar un failover controlado en ventana de mantenimiento (reinicia ha-uptime del Primary)
FGT-DC-A # diagnose sys ha reset-uptime
```

---

## 6. Escenario Práctico Resuelto: Desincronización Persistente y Fallo de Reserva SSH

**Contexto:** Tras añadir un nuevo VDOM y certificados SSL en el clúster, la GUI muestra un ícono de advertencia rojo indicando **"Out of Sync"** en el nodo Secondary, y el administrador tampoco logra acceder por IP administrativa dedicada al Secondary.

**Paso 1 — Verificar hashes `checksum`:** Al ejecutar `diagnose sys ha checksum cluster`, la línea `global` coincide, pero `root` presenta un hash distinto en el nodo `FG100FTK21005678`. Al ejecutar `diagnose sys ha checksum show root` en ambos nodos (entrando al Secondary mediante `execute ha manage 1 admin`), se detecta diferencia en `firewall.policy` y `vpn.certificate.local`.

**Paso 2 — Inspeccionar conectividad Heartbeat y demonio `hasync`:** Con `diagnose sys ha dump-by-vcluster` y `diagnose netlink interface list port7`, se descubre que `port8` presenta errores CRC físicos por un módulo SFP defectuoso, saturando la cola de retransmisión de `hasync` en `port7`.

**Paso 3 — Corrección controlada:**
1. Reemplazar el transceptor SFP defectuoso en `port8` y validar `RX/TX errors = 0`.
2. Si la discrepancia persiste por caché de archivos de certificados, ejecutar en ambos nodos `diagnose sys ha checksum recalculate` y forzar sincronización desde el Secondary con `execute ha synchronize start`.
3. Para el acceso a la interfaz `mgmt`, confirmar en `config system ha` que `ha-mgmt-status` está `enable`, que cada nodo posee su propia IP dentro de `config system interface -> edit "mgmt"` (esta interfaz **no se sincroniza** por HA cuando está declarada en `ha-mgmt-interfaces`), y que el parámetro `set dst 0.0.0.0 0.0.0.0` dentro de `ha-mgmt-interfaces` permite responder hacia subredes remotas de administración.

---

## Errores Comunes y Troubleshooting en Producción

1. **Pérdida de conectividad durante 20–30 segundos tras failover aunque `get system ha status` cambió en < 1 s:** Causado por switches de acceso/core sin **PortFast (STP Edge)** en los puertos hacia FortiGate o porque los switches conservan la tabla ARP/MAC vieja. Activa `spanning-tree portfast` en el switch y verifica en FortiOS que `set arps 5` esté activo en `config system ha`.
2. **El nodo Secondary se reinicia en bucle o nunca se une al clúster:** Verifica discrepancia exacta de build de firmware (`get system status`), discrepancia en tamaño de disco o modo FIPS/VDOM (`set vdom-mode`), o cables `hbdev` cruzados hacia interfaces incorrectas. Ambos nodos deben tener la misma cantidad y tipo de VDOMs antes de unirlos.
3. **Al conectar una laptop al puerto `mgmt` del Secondary no responde al ping:** La interfaz está declarada en `ha-mgmt-interfaces` pero olvidaron añadir `ping`, `https` o `ssh` en `set allowaccess` de la interfaz `mgmt` en el nodo Secondary, o falta la ruta de retorno en `config ha-mgmt-interfaces -> set gateway`.
4. **Conectar solo un puerto `hbdev` en producción:** Si ese único cable o puerto falla, ambos equipos sufren *Split-Brain* inmediato y colisionan con la misma MAC virtual. Nunca despliegues un clúster FGCP con menos de **dos enlaces `hbdev`**.
5. **Olvidar `set monitor` en puertos críticos:** Sin `set monitor "port1" "port2"`, si alguien desconecta el cable WAN del Primary, el equipo sigue vivo por heartbeat y **no realiza failover**, dejando a toda la empresa sin Internet mientras el Secondary tiene su cable WAN conectado y funcional.

---

## Checklist de Dominio y Verificación Rápida

- [ ] Hardware, versión exacta/build de FortiOS, licencias FortiGuard y modo VDOM idénticos en todos los miembros del clúster.
- [ ] Mínimo **2 puertos `hbdev` dedicados** (preferiblemente punto a punto directo o en VLANs aisladas sin filtros L2) sin errores CRC ni pérdida de tramas.
- [ ] `set override disable` verificado (salvo requerimiento explícito de diseño determinista) y prioridades escalonadas (`200` vs `100`).
- [ ] `set session-pickup enable` y `set session-pickup-connectionless enable` activos para evitar cortes en TCP y VoIP UDP durante failover.
- [ ] Interfaces críticas WAN y LAN incluidas en `set monitor`, junto con `ha-mgmt-interfaces` configurada con gateway propio en cada nodo.
- [ ] `diagnose sys ha checksum cluster` muestra hashes idénticos en `global`, `root` y `all` antes de entregar a producción, y prueba real de desconexión realizada en ventana controlada.
