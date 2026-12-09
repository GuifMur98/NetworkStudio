---
title: "FortiGate 11 · SD-WAN con Múltiples Enlaces WAN y SLA Health Checks"
order: 20
category: "Fortinet FortiGate"
description: "Ingeniería de tráfico SD-WAN nativo en FortiOS 7.x: zonas SD-WAN, Performance SLA (latencia, jitter, packet loss), reglas de conmutación automática y balanceo."
readTimeMinutes: 45
---

# Manual Técnico: SD-WAN Nativo, Performance SLA y Reglas de Tráfico en FortiGate

En **FortiOS 7.x**, SD-WAN no constituye una licencia adicional ni un módulo externo desconectado del plano de seguridad: es una funcionalidad nativa del sistema operativo acelerada directamente por los procesadores ASIC (**NP6/NP7**) de la plataforma. Tradicionalmente, conectar una sede corporativa a dos o más proveedores de Internet (por ejemplo, una fibra óptica dedicada y un enlace de banda ancha o LTE/5G de respaldo) obligaba al administrador a mantener rutas estáticas con distinta distancia administrativa o *Policy-Based Routing (PBR)* frágiles, además de duplicar decenas de políticas de firewall para `port1` y `port2`. El problema fundamental de ese enfoque clásico radica en que el enrutamiento estático solo reacciona cuando la interfaz física pierde portadora eléctrica (*link down*), pero permanece ciego ante degradaciones silenciosas en la red del operador (*brownouts*): pérdida de paquetes del 8 %, latencia disparada a 350 ms o congestión en el núcleo del ISP que destruye llamadas VoIP y sesiones SaaS mientras el puerto Ethernet sigue marcando `UP`.

El motor **Secure SD-WAN** de FortiGate resuelve esta limitación en dos frentes simultáneos. Primero, abstrae todos los enlaces físicos y túneles IPsec superpuestos (*overlay*) dentro de **SD-WAN Zones**, permitiendo redactar una única matriz de políticas NGFW e inspección UTM hacia la zona lógica. Segundo, introduce el demonio de telemetría activa y pasiva **`lnkmt`** (*Link Monitor*), encargado de medir continuamente latencia, *jitter* y pérdida de paquetes hacia objetivos reales en Internet o hacia un Hub corporativo, alimentando en tiempo real las decisiones de reenvío por aplicación (*Application Steering*) mediante la base de datos **ISDB** (*Internet Service Database*) y **Application Control**.

---

## 1. Arquitectura SD-WAN: Zonas, Miembros, Health Checks y Reglas

![Arquitectura FortiGate SD-WAN: Underlay multi-WAN, Performance SLA y App Steering](/illustrations/manuals/fortigate-11-sd-wan.svg)

La arquitectura ilustrada se articula en cuatro capas acopladas que trabajan de forma coordinada sobre la tabla de enrutamiento (RIB/FIB) y el motor de sesiones del kernel:

1. **SD-WAN Zones (`config zone`):** Son contenedores lógicos que agrupan interfaces con un propósito común. Por defecto existe la zona `virtual-wan-link`, pero en arquitecturas empresariales y despliegues **ADVPN / Hub-and-Spoke** es una buena práctica segregar el tráfico creando zonas dedicadas como `ZONA_UNDERLAY` (para `port1` fibra ISP-A y `port2` LTE ISP-B) y `ZONA_OVERLAY` (para los túneles `HUB1_VPN1` y `HUB1_VPN2`). Las políticas de firewall (`config firewall policy`) y las rutas estáticas referencian la zona completa, no los miembros individuales. Cabe recordar que **no es posible** mover tráfico entre dos miembros pertenecientes a una misma zona SD-WAN a menos que habilites explícitamente `set intra-zone-traffic allow` dentro de la política o ajustes el diseño en zonas separadas.
2. **SD-WAN Members (`config members`):** Cada interfaz participante recibe un identificador numérico secuencial (`1`, `2`, `3`...), su `gateway` de siguiente salto (o dinámico si usa DHCP/PPPoE), un **`cost`** (costo administrativo usado para desempatar cuando varios enlaces cumplen el SLA), una **`priority`** utilizada por la FIB para desempates en ruta de retorno y un **`weight`** o **`volume-ratio`** para algoritmos de reparto de carga en la regla implícita. También permite definir `spillover-threshold` (umbral de ancho de banda en kbps para desborde).
3. **Performance SLA / Health Checks (`config health-check`):** Configura sondas activas (`ping`, `tcp-echo`, `http`, `twamp`, `dns`, `udp-echo`) o medición pasiva (`passive` / `prefer-passive` basada en el handshake TCP y datos reales de sesiones NP7/CPU) hacia uno o dos servidores de referencia. Cada *Health Check* puede contener múltiples perfiles **`config sla`** con distintos umbrales de latencia (ms), *jitter* (ms) y *packet loss* (%). Por ejemplo, una misma sonda hacia `8.8.8.8` puede alimentar un SLA estricto (`id 1`: latencia < 60 ms, pérdida < 1 %) para telefonía SIP y un SLA tolerante (`id 2`: latencia < 200 ms, pérdida < 5 %) para navegación web general.
4. **SD-WAN Rules (`config service`):** Equivalen a un PBR inteligente de capa 3 a capa 7 evaluado estrictamente de arriba hacia abajo (**Top-Down**). Cada regla combina criterios de origen (IP, subred, usuario/grupo FSSO), destino (IP/FQDN, **ISDB** como `Microsoft-Office365` o **Application Control** como `Zoom` o `Salesforce`), protocolo/puerto y una estrategia de selección de miembro saliente. Si el primer paquete de una sesión coincide con una regla y el miembro seleccionado cumple los criterios, la decisión queda vinculada a la sesión (sujeta a re-evaluación según configuración).

---

## 2. Mecánica Interna: Orden de Evaluación de Rutas, ISDB y Demonio `lnkmt`

Comprender cómo interactúa SD-WAN con la tabla de enrutamiento convencional evita el 80 % de los errores de diseño en producción. En FortiOS, **SD-WAN Rules no reemplazan la existencia de rutas válidas en la FIB**: actúan como un filtro selector sobre rutas que ya existen y son válidas (*eligible routes*). Si un enlace tiene una ruta en la RIB/FIB hacia el destino y pasa la comprobación de ruta válida, la regla SD-WAN puede seleccionarlo. Si un miembro pierde su ruta en la FIB (por ejemplo, si el `health-check` tiene habilitado `update-static-route enable` y la interfaz falla completamente), ese miembro queda excluido automáticamente de la elegibilidad de ruta.

El flujo de decisión para un paquete nuevo (*first packet*, que aún no tiene entrada en la tabla de sesiones) sigue esta secuencia exacta:

1. **Búsqueda en Policy Routes tradicionales (`config router policy`):** Si existen rutas de política clásicas anteriores a SD-WAN, tienen precedencia sobre `config service`. Se recomienda migrar todas las PBR heredadas hacia `config service` dentro de SD-WAN para unificar visibilidad.
2. **Evaluación Top-Down de `config service` (SD-WAN Rules):** FortiOS compara el paquete contra las reglas explícitas en orden secuencial.
   - Si la regla usa **Application Control** o **ISDB** (aprendizaje L7): dado que durante el *TCP 3-way handshake* (SYN) el firewall todavía no conoce la aplicación L7, FortiOS consulta la **caché dinámica de aplicaciones ISDB/App-Ctrl** (`diagnose sys sdwan internet-service-app-ctrl-list`). Las primeras sesiones hacia un servidor permiten clasificar la IP:puerto de destino en el motor IPS y guardarla en caché; las sesiones subsecuentes ya coinciden desde el primer paquete SYN y toman el enlace correcto sin causar *asymmetric routing*.
3. **Verificación de ruta válida en FIB:** El miembro elegido por la regla SD-WAN debe poseer una ruta activa hacia la IP destino en la tabla de enrutamiento del VDOM. Si la regla elige `port2`, pero la ruta por defecto hacia `virtual-wan-link` solo tiene ruta válida por `port1`, `port2` será descartado. Por eso es fundamental que todas las rutas por defecto o específicas por enlace compartan la misma **Distancia Administrativa** (por defecto `1` o `10`) para que todas permanezcan instaladas en la FIB simultáneamente (*ECMP/multiple active routes*).
4. **Caída en la *Implicit SD-WAN Rule*:** Si ninguna regla explícita coincide, el tráfico cae al final en la regla implícita, gobernada por el parámetro global `load-balance-mode` dentro de `config system sdwan`.

---

## 3. Estrategias Oficiales de Selección y Modos de Balanceo Global

### Modos de Selección en SD-WAN Rules (`config service`)

| Modo SD-WAN (`set mode`) | Lógica de Selección de Miembro | Parámetro de Desempate | Caso de Uso Recomendado |
| :--- | :--- | :--- | :--- |
| **`manual`** | Utiliza el orden fijo definido en `priority-members` ignorando métricas de calidad SLA (solo verifica estado *alive/up*) | Orden de lista en `priority-members` | Enlaces heredados o tráfico administrativo donde basta conectividad binaria |
| **`priority`** (*Best Quality*) | Evalúa en vivo la métrica configurada en `quality-link` (latencia, *jitter*, pérdida o ancho de banda disponible) y envía todo por el mejor enlace | `cost` del miembro (si hay empate exacto en métrica) | Tráfico de videoconferencia, VDI o streaming sensible a fluctuaciones instantáneas |
| **`sla`** (*Lowest Cost SLA*) | Elige el enlace de **menor `cost`** (o primero en lista según `tie-break`) que **cumpla todos los umbrales SLA** configurados; no conmuta mientras cumpla el SLA | `cost` → orden en `priority-members` → `fib-best-match` | **Más común:** preferir Fibra dedicada principal y conmutar a LTE/ISP-B solo si se degrada o cae |
| **`load-balance`** (*Maximize Bandwidth SLA*) | Distribuye nuevas sesiones en *Round-Robin* ponderado entre **todos** los miembros que simultáneamente cumplan el SLA | `weight` configurado por miembro | Aprovechar el 100 % del ancho de banda combinado para descargas HTTP/SaaS masivas |

### Algoritmos de la Regla Implícita (`load-balance-mode`)

Cuando ninguna regla SD-WAN explícita aplica, la *Implicit Rule* reparte sesiones nuevas según cinco algoritmos globales:

| Algoritmo (`set load-balance-mode`) | Cómo Distribuye las Sesiones | Impacto en Aplicaciones Reales |
| :--- | :--- | :--- |
| **`source-ip-based`** (Defecto) | Hash de la IP de origen: un mismo usuario interno sale siempre por el mismo enlace | Máxima compatibilidad con portales bancarios o sesiones que validan IP pública única |
| **`weight-based`** | Distribuye sesiones proporcionalmente al `weight` asignado en cada miembro (ej. `70` vs `30`) | Ideal cuando ISP-1 es de 500 Mbps e ISP-2 es de 200 Mbps |
| **`usage-based`** (*Spillover*) | Envía todo por el primer miembro hasta alcanzar `spillover-threshold` (kbps) y desborda excedente al segundo | Útil para enlaces secundarios medidos por consumo (LTE/satelital) |
| **`source-dest-ip-based`** | Hash de par IP origen + IP destino | Mejor distribución que `source-ip-based` manteniendo persistencia hacia cada servidor destino |
| **`measured-volume-based`** | Reparte según `volume-ratio` acumulado de bytes reales transmitidos/recibidos | Equilibra consumo mensual de datos entre enlaces con cuotas o capacidades dispares |

---

## 4. Configuración Completa en CLI: Dual ISP + Overlay IPSec + SLA Multi-Perfil

El siguiente escenario implementa un FortiGate en sucursal con dos enlaces Underlay (`port1` fibra dedicada 500 Mbps, `port2` LTE/cable 100 Mbps), dos zonas SD-WAN separadas (`ZONA_UNDERLAY` y `ZONA_OVERLAY`), sondas hacia DNS públicos y hacia el Hub central, una regla crítica de VoIP/Teams por calidad SLA, una regla de Microsoft 365 por ISDB y una política de firewall única.

```fortigate
# =========================================================================
# 1. DEFINICIÓN DE ZONAS, MIEMBROS Y PERFORMANCE SLA EN SD-WAN
# =========================================================================
config system sdwan
    set status enable
    set load-balance-mode source-dest-ip-based

    config zone
        edit "ZONA_UNDERLAY"
            set service-sla-tie-break fib-best-match
        next
        edit "ZONA_OVERLAY"
        next
    end

    config members
        edit 1
            set interface "port1"
            set zone "ZONA_UNDERLAY"
            set gateway 203.0.113.1
            set cost 10
            set priority 1
            set weight 80
        next
        edit 2
            set interface "port2"
            set zone "ZONA_UNDERLAY"
            set gateway 198.51.100.1
            set cost 50
            set priority 5
            set weight 20
        next
        edit 3
            set interface "HUB_VPN_ISP1"
            set zone "ZONA_OVERLAY"
            set cost 10
            set priority 1
        next
        edit 4
            set interface "HUB_VPN_ISP2"
            set zone "ZONA_OVERLAY"
            set cost 30
            set priority 5
        next
    end

    # Sonda activa hacia Internet con dos perfiles SLA (Estricto VoIP y Estándar SaaS)
    config health-check
        edit "SLA_INTERNET_PROBES"
            set server "8.8.8.8" "1.1.1.1"
            set protocol ping
            set interval 500
            set probe-timeout 500
            set failtime 3
            set recoverytime 5
            set sla-fail-log-period 10
            set sla-pass-log-period 30
            set update-static-route enable
            set members 1 2
            config sla
                edit 1
                    set link-cost-factor latency jitter packet-loss
                    set latency-threshold 60
                    set jitter-threshold 15
                    set packetloss-threshold 1
                next
                edit 2
                    set link-cost-factor latency packet-loss
                    set latency-threshold 180
                    set packetloss-threshold 5
                next
            end
        next
        # Sonda hacia loopback interna del Hub corporativo sobre los túneles Overlay
        edit "SLA_HUB_OVERLAY"
            set server "10.254.0.1"
            set protocol twamp
            set interval 1000
            set failtime 3
            set recoverytime 6
            set members 3 4
            config sla
                edit 1
                    set latency-threshold 90
                    set jitter-threshold 20
                    set packetloss-threshold 1
                next
            end
        next
    end

    # =========================================================================
    # 2. REGLAS SD-WAN (EVALUADAS TOP-DOWN)
    # =========================================================================
    config service
        edit 1
            set name "VOIP_Y_VIDEOCONFERENCIA"
            set mode sla
            set src "LAN_VOZ" "LAN_CORP"
            set dst "all"
            set protocol 17
            set start-port 5060
            set end-port 5061
            set hold-down-time 15
            config sla
                edit "SLA_INTERNET_PROBES"
                    set id 1
                next
            end
            set priority-members 1 2
        next
        edit 2
            set name "M365_DIRECT_INTERNET_ISDB"
            set mode sla
            set src "LAN_CORP"
            set internet-service enable
            set internet-service-name "Microsoft-Office365"
            config sla
                edit "SLA_INTERNET_PROBES"
                    set id 2
                next
            end
            set priority-members 1 2
        next
        edit 3
            set name "CORP_ERP_VIA_OVERLAY"
            set mode priority
            set src "LAN_CORP"
            set dst "RED_DATACENTER_HQ"
            set health-check "SLA_HUB_OVERLAY"
            set link-cost-factor latency
            set priority-members 3 4
        next
    end
end

# =========================================================================
# 3. RUTAS ESTÁTICAS HACIA LAS ZONAS SD-WAN
# =========================================================================
config router static
    edit 1
        set dst 0.0.0.0 0.0.0.0
        set distance 1
        set sdwan-zone "ZONA_UNDERLAY"
    next
    edit 2
        set dst 10.100.0.0 255.255.0.0
        set distance 1
        set sdwan-zone "ZONA_OVERLAY"
    next
end

# =========================================================================
# 4. POLÍTICAS DE FIREWALL REFERENCIANDO ZONAS SD-WAN (SIN DUPLICACIÓN)
# =========================================================================
config firewall policy
    edit 10
        set name "CORP_TO_INTERNET_SDWAN"
        set srcintf "port3"
        set dstintf "ZONA_UNDERLAY"
        set action accept
        set srcaddr "LAN_CORP" "LAN_VOZ"
        set dstaddr "all"
        set schedule "always"
        set service "ALL"
        set utm-status enable
        set application-list "APP_CTRL_CORP"
        set ssl-ssh-profile "certificate-inspection"
        set nat enable
        set logtraffic all
    next
    edit 11
        set name "CORP_TO_HQ_OVERLAY"
        set srcintf "port3"
        set dstintf "ZONA_OVERLAY"
        set action accept
        set srcaddr "LAN_CORP"
        set dstaddr "RED_DATACENTER_HQ"
        set schedule "always"
        set service "ALL"
        set logtraffic all
    next
end
```

> **Nota sobre `snat` y persistencia de sesiones (`hold-down-time` y `route-tag`):** Cuando el enlace `port1` falla y el tráfico pasa a `port2`, las sesiones existentes en `port1` se invalidan si el enlace cae (`update-static-route enable` fuerza la expiración de sesiones cuyo next-hop desaparece). Sin embargo, si `port1` solo violó el SLA sin caer físicamente y luego se recupera, las sesiones TCP/UDP que ya migraron a `port2` permanecerán allí salvo que configures `set tie-break` o habilites `snat-route-change` a nivel de sistema, evitando cortes abruptos en descargas activas pero permitiendo que las nuevas sesiones vuelvan de inmediato al miembro principal. Además, `hold-down-time 15` evita oscilaciones (*flapping*) si la latencia bordea el umbral exacto de 60 ms.

---

## 5. Verificación Operativa y Lectura de Salidas Reales

Para auditar el funcionamiento interno en tiempo real, utiliza los comandos `diagnose sys sdwan`:

```fortigate
# 1. Consultar estado de miembros, sesiones activas, volumen y estado alive/dead
FGT-SUCURSAL # diagnose sys sdwan member
Member(1): interface: port1, flags=0x0 , gateway: 203.0.113.1, priority: 1 1024, weight: 80
Member(2): interface: port2, flags=0x0 , gateway: 198.51.100.1, priority: 5 1024, weight: 20
Member(3): interface: HUB_VPN_ISP1, flags=0x0 , gateway: 0.0.0.0, priority: 1 1024, weight: 0
Member(4): interface: HUB_VPN_ISP2, flags=0x0 , gateway: 0.0.0.0, priority: 5 1024, weight: 0

# 2. Inspeccionar métricas en vivo de cada sonda Performance SLA
FGT-SUCURSAL # diagnose sys sdwan health-check
Health Check(SLA_INTERNET_PROBES):
Seq(1 port1): state(alive), packet-loss(0.000%) latency(14.230), jitter(1.120), mos(4.40), bandwidth-up(498000), bandwidth-dw(499200) sla_map=0x3
Seq(2 port2): state(alive), packet-loss(0.000%) latency(42.810), jitter(6.450), mos(4.28), bandwidth-up(95000), bandwidth-dw(98000) sla_map=0x3

# 3. Verificar qué miembro selecciona actualmente cada regla SD-WAN
FGT-SUCURSAL # diagnose sys sdwan service
Service(1): Address Mode(IPV4) flags=0x200 use-shortcut-sla
  Gen(1), TOS(0x0/0x0), Protocol(17: 5060->5061), Mode(sla), sla-compare-order
  Members(2):
    1: Seq_num(1 port1), alive, sla(0x1), gid(0), cfg_order(0), local cost(10), selected
    2: Seq_num(2 port2), alive, sla(0x1), gid(1), cfg_order(1), local cost(50)
  Src address(2):
        10.20.10.0-10.20.10.255
        10.20.20.0-10.20.20.255
  Dst address(1):
        0.0.0.0-255.255.255.255
```

Observa el campo **`sla_map=0x3`** en `diagnose sys sdwan health-check`: es una máscara de bits hexadecimal donde el bit 0 (`0x1`) representa cumplimiento del `sla id 1` y el bit 1 (`0x2`) representa cumplimiento del `sla id 2`. Un valor `0x3` (`0b11`) significa que ambos perfiles SLA se cumplen simultáneamente. Si `port1` subiera a 95 ms de latencia, su `sla_map` cambiaría a `0x2` (cumple `sla 2` para M365 pero falla `sla 1` para VoIP), causando que la regla 1 (`VOIP_Y_VIDEOCONFERENCIA`) conmute automáticamente a `port2` mientras Microsoft 365 sigue operando sin interrupción sobre la fibra de `port1`.

---

## 6. Escenario Práctico Resuelto: Brownout en ISP Principal sin Caída Física

**Contexto:** Una clínica con 120 puestos reporta audio entrecortado en sus teléfonos IP SIP y desconexiones en su historial clínico en la nube, aunque el enlace de fibra `port1` no muestra pérdida de enlace físico en el router del operador ni alarmas en el switch de acceso.

**Paso 1 — Diagnóstico de métricas SLA:** Al ejecutar `diagnose sys sdwan health-check` se observa que `port1` presenta `latency(145.600), jitter(38.900), packet-loss(4.000%)` y `sla_map=0x2`. Sin embargo, las llamadas seguían saliendo por `port1` porque el ingeniero anterior había dejado la regla `VOIP_Y_VIDEOCONFERENCIA` en modo `manual` o sin perfil `sla id 1` asignado.

**Paso 2 — Análisis de sesiones activas:** Al consultar `diagnose sys session filter dport 5060` seguido de `diagnose sys session list`, se confirma que las sesiones UDP largas de registro SIP mantienen `dev=port1` con `nat=203.0.113.2` y el enlace degradado nunca las expiró porque `update-static-route` solo actúa ante estado `dead` (100 % pérdida durante `failtime`), no ante degradación parcial.

**Paso 3 — Resolución e ingeniería correctiva:**
1. Cambiar la regla VoIP a `set mode sla` vinculada al perfil estricto `sla id 1` (`latency-threshold 60`, `jitter-threshold 15`, `packetloss-threshold 1`).
2. Configurar `set interval 500` y `set failtime 3` para detectar degradación en 1.5 segundos.
3. Si el PBX remoto requiere que las sesiones SIP activas no queden colgadas en `port1` tras violar el SLA, habilitar el comando global `config system global -> set snat-route-change enable` o configurar en la interfaz/sesión el comportamiento deseado, y verificar con `diagnose sys sdwan service` que `Seq_num(2 port2)` pasó inmediatamente a estado `selected`.

---

## Errores Comunes y Troubleshooting en Producción

1. **Error al agregar `port1` a una zona SD-WAN ("Interface is in use"):** Ocurre cuando la interfaz aún tiene referencias directas en `config router static`, `config firewall policy`, `config firewall vip` o servidores DHCP/IPsec vinculados de forma incompatible. Limpia o migra primero las políticas y rutas estáticas hacia `ZONA_UNDERLAY` o `virtual-wan-link`.
2. **El Health Check marca `dead` aunque los usuarios navegan:** El objetivo configurado (o un firewall intermedio del ISP) bloquea paquetes ICMP Echo. Cambia `set protocol tcp-echo` (puerto 7), `http` (puerto 80 hacia `/`) o `dns` hacia `8.8.8.8` / `1.1.1.1`. Además, configura siempre **dos IPs distintas** en `set server` para evitar falsos positivos si un único servidor sonda entra en mantenimiento.
3. **Las reglas SD-WAN basadas en aplicaciones (ISDB / App Control) no hacen *match* al primer intento:** El perfil de política de firewall asociado a la zona SD-WAN **debe** tener habilitado `set application-list` y `set utm-status enable` (aunque sea en modo solo monitorización) para que el motor IPS inspeccione el tráfico y alimente la caché L7 del demonio SD-WAN. Sin perfil de aplicaciones en la política de firewall, el aprendizaje L7 nunca ocurre.
4. **Rutas por defecto con diferente distancia administrativa:** Si `port1` (PPPoE o DHCP) recibe distancia `5` y `port2` recibe distancia `10`, la tabla FIB solo instala la ruta de `port1`. Cuando la regla SD-WAN intenta elegir `port2`, el kernel descarta la decisión porque `port2` no tiene ruta activa en FIB. Iguala la distancia (`set distance 1` en ambos clientes DHCP/PPPoE o en `config router static`).
5. **Tráfico saliente hacia el propio FortiGate o túneles IPsec no obedece reglas SD-WAN:** El tráfico originado por el propio firewall (*local-out*, como consultas FortiGuard, NTP, Syslog o negociación IKE) no pasa por `config service` de forma predeterminada; utiliza `set source-ip` o `set interface-select-method sdwan` en cada servicio (`config system fortiguard`, `config log syslogd setting`, etc.).

---

## Checklist de Dominio y Verificación Rápida

- [ ] Todas las interfaces WAN físicas y túneles overlay están agrupados en zonas SD-WAN coherentes (`ZONA_UNDERLAY`, `ZONA_OVERLAY`) sin referencias huérfanas en políticas.
- [ ] Las rutas estáticas (`0.0.0.0/0`) y dinámicas (DHCP/PPPoE) apuntan a la zona SD-WAN y mantienen la **misma distancia administrativa** para que todos los enlaces permanezcan elegibles en la FIB.
- [ ] Cada `health-check` utiliza al menos dos destinos resilientes y un protocolo no bloqueado (`ping`, `http`, `dns`, `twamp`) con `interval`, `failtime` y `recoverytime` calibrados sin provocar *flapping*.
- [ ] Las políticas de firewall hacia zonas SD-WAN tienen habilitado un `application-list` cuando se utilizan reglas L7 (`internet-service` o `application`).
- [ ] Verificaste en CLI con `diagnose sys sdwan health-check` (`sla_map` esperado) y `diagnose sys sdwan service` (`selected` correcto) simulando una desconexión o degradación controlada antes de pasar a producción.
