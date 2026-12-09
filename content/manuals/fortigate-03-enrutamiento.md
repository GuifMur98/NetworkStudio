---
title: "FortiGate 03 · Enrutamiento Estático, Dinámico (OSPF/BGP) y Policy Routing"
order: 12
category: "Fortinet FortiGate"
description: "Gestión completa de la tabla FIB y RIB en FortiOS: rutas estáticas, rutas por defecto con Blackhole, OSPFv2 multiárea, BGP y Policy-Based Routing (PBR)."
readTimeMinutes: 50
---

# Manual Técnico: Enrutamiento Estático, OSPF, BGP y PBR en FortiGate

En **FortiOS 7.x**, el motor de enrutamiento no se limita a seleccionar la interfaz de salida hacia un destino. Como dispositivo de seguridad *stateful*, FortiGate utiliza la tabla de enrutamiento en dos sentidos críticos: para decidir el salto siguiente del tráfico saliente y para ejecutar la validación anti-spoofing **Reverse Path Forwarding (RPF)** sobre cada paquete entrante. Una mala comprensión de la diferencia entre **Administrative Distance** y **Priority**, o una ruta ausente en la tabla del kernel cuando se aplica **Policy-Based Routing (PBR)**, provoca caídas intermitentes y descartes silenciosos difíciles de diagnosticar.

Este manual analiza la arquitectura interna de **RIB vs FIB**, el pipeline completo de decisión entre **PBR**, **SD-WAN Rules** y **FIB**, el diseño de redundancia WAN con rutas estáticas y rutas **Blackhole**, la implementación de **OSPFv2 multiárea** y **BGP**, y la batería de comandos de diagnóstico en tiempo real.

---

## 1. Pipeline de Decisión de Enrutamiento: PBR, SD-WAN, RIB/FIB y RPF

![Pipeline de decisión de enrutamiento en FortiOS: PBR, SD-WAN Rules, RIB/ECMP y RPF](/illustrations/manuals/fortigate-03-enrutamiento.svg)

Al evaluar hacia qué interfaz reenviar el primer paquete de una nueva sesión (y antes de seleccionar la política de firewall definitiva), FortiGate recorre un pipeline jerárquico estricto:
1. **Validación RPF en la interfaz de ingreso:** Antes de aceptar el paquete, el kernel busca la **IP origen** en la tabla de rutas. En modo **`feasible`** (predeterminado en versiones recientes de FortiOS, también denominado *loose/feasible*), basta con que exista alguna ruta activa en la FIB hacia la IP origen a través de la interfaz por la que entró el paquete (aunque no sea la de menor métrica/prioridad). En modo **`strict`**, exige que la *mejor* ruta activa en la FIB apunte por esa interfaz entrante. Si no supera RPF, el paquete se descarta inmediatamente (`reverse path check fail, drop`).
2. **Policy-Based Routing (`config router policy`):** Se evalúa primero por encima de la tabla de rutas estándar y de las reglas SD-WAN. Permite anular la ruta estándar basándose en interfaz entrante, IP origen/destino, protocolo L4, rango de puertos o servicio/aplicación.
3. **SD-WAN Rules (`config system sdwan` -> `service`):** Si no coincidió ninguna regla PBR (o la regla PBR deriva explícitamente a `stop-policy-routing` / SD-WAN), FortiGate evalúa las reglas SD-WAN basadas en SLA de latencia, jitter y pérdida de paquetes.
4. **FIB (*Forwarding Information Base*) / ECMP:** Si ninguna regla PBR ni SD-WAN interceptó el flujo, consulta la tabla **FIB** del kernel (`get router info kernel`), derivada de las mejores rutas ganadoras de la **RIB** (*Routing Information Base*). Si hay múltiples rutas empatadas con igual prefijo, igual *Distance* e igual *Priority*, ejecuta balanceo **ECMP** (*Equal-Cost Multi-Path*).

| Criterio de Evaluación | Orden | Comportamiento Interno en FortiOS 7.x |
| :--- | :---: | :--- |
| **Longest Prefix Match** | 1 | El prefijo más específico (`/28`) gana siempre sobre `/24` o `0.0.0.0/0`, sin importar el protocolo |
| **Administrative Distance** | 2 | Conectadas `0`, Estáticas `10`, eBGP `20`, OSPF `110`, iBGP `200`, Dinámicas DHCP/PPPoE `5`. Solo la menor distancia entra en la FIB activa |
| **Priority** (Estáticas/SD-WAN) | 3 | Desempata rutas activas de igual distancia; **ambas permanecen en la FIB** habilitando ECMP (si empatan) o respaldo activo con **paso de RPF** en ambos enlaces |
| **ECMP (`v4-ecmp-mode`)** | 4 | Si empatan prefijo, distancia y prioridad, balancea sesiones por `source-ip-based` (defecto), `weight-based`, `usage-based` o `source-dest-ip-based` |

### Diferencia Vital entre *Distance* y *Priority* en Enlaces Dual-WAN
Si configuras el ISP Principal con `distance 10` y el ISP Respaldo con `distance 20`, la ruta del ISP Respaldo **no se instala en la FIB** mientras el ISP Principal esté activo. Esto significa que si recibes tráfico entrante legítimo por el ISP2 (por ejemplo, una conexión hacia una VIP o un túnel VPN secundario por `port2`), **el chequeo RPF descartará los paquetes en `port2`** porque la única ruta activa hacia Internet en la FIB apunta por `port1`.
La solución estándar en FortiOS es asignar **igual `distance 10`** a ambos ISPs y diferenciarlos mediante **`priority`** (`priority 1` en `port1` y `priority 10` en `port2`): así ambas rutas viven activas en la FIB pasando el chequeo RPF en ambas interfaces, mientras todo el tráfico saliente prefiere `port1` por tener menor valor numérico de prioridad.

---

## 2. Rutas Estáticas Redundantes, Link-Monitor y Rutas Blackhole

En entornos sin BGP hacia los proveedores, la redundancia WAN exige detectar fallos más allá de la capa física (por si falla el router del ISP aguas arriba manteniendo el enlace Ethernet en `UP`). Esto se logra combinando **Link Health Monitor** (`config system link-monitor`) o SD-WAN Performance SLAs con rutas estáticas de igual distancia. Adicionalmente, cuando existen túneles IPsec hacia redes privadas RFC 1918 (`10.0.0.0/8`), es fundamental declarar una **ruta Blackhole** con distancia administrativa alta (`254`): si el túnel IPsec cae, la ruta por defecto hacia Internet (`0.0.0.0/0`) nunca debe absorber y fugar paquetes privados hacia el ISP.

```fortigate
config router static
    edit 1
        set dst 0.0.0.0 0.0.0.0
        set gateway 203.0.113.1
        set device "port1"
        set distance 10
        set priority 1
        set comment "ISP1 Principal"
    next
    edit 2
        set dst 0.0.0.0 0.0.0.0
        set gateway 198.51.100.1
        set device "port2"
        set distance 10
        set priority 10
        set comment "ISP2 Respaldo (mantiene RPF valido en port2)"
    next
    edit 3
        set dst 10.0.0.0 255.0.0.0
        set blackhole enable
        set distance 254
        set comment "Descarta RFC1918 si cae la ruta especifica o tunel VPN"
    next
end

# Link Monitor para retirar automaticamente la ruta estatica de port1 si falla el salto ISP
config system link-monitor
    edit "CHK_ISP1"
        set srcintf "port1"
        set server "8.8.8.8" "1.1.1.1"
        set protocol ping
        set gateway-ip 203.0.113.1
        set interval 500
        set failtime 5
        set recoverytime 5
        set update-static-route enable
    next
end
```

---

## 3. Enrutamiento Dinámico: OSPFv2 Multiárea y BGP

FortiOS ejecuta el demonio de enrutamiento dinámico **`zebos` / `ospfd` / `bgpd`** integrado. En **OSPFv2**, asegúrate de configurar un `router-id` explícito de 32 bits (preferiblemente una interfaz Loopback) para evitar cambios inesperados de ID ante reinicios o bajas de enlaces físicos, igualar el `auto-cost-ref-bandwidth` en toda la topología (por ejemplo `1000` o `10000` Mbps, ya que el estándar de 100 Mbps no diferencia enlaces de 1G y 10G), definir enlaces punto a punto para acelerar la convergencia evitando elecciones DR/BDR innecesarias y declarar como `passive` las interfaces LAN hacia usuarios finales.

### Configuración Completa de OSPFv2 Multiárea
```fortigate
config router ospf
    set router-id 10.255.0.1
    set auto-cost-ref-bandwidth 10000
    config area
        edit 0.0.0.0
        next
        edit 0.0.0.10
            set type stub
        next
    end
    config network
        edit 1
            set prefix 10.10.0.0 255.255.255.0
            set area 0.0.0.0
        next
        edit 2
            set prefix 192.168.10.0 255.255.255.0
            set area 0.0.0.10
        next
    end
    config ospf-interface
        edit "OSPF_CORE_P2P"
            set interface "port1"
            set network-type point-to-point
            set mtu-ignore enable
        next
        edit "LAN_PASSIVE"
            set interface "port3"
            set passive enable
        next
    end
end
```

### Peering eBGP con Políticas de Filtrado (`prefix-list` / `route-map`)
En **BGP**, la regla de oro en FortiGate es recordar que `config network` solo anunciará un prefijo **si existe una coincidencia exacta (red y máscara) en la tabla de enrutamiento activa**, salvo que exista una ruta estática o Blackhole resumida coincidente. Además, habilita `soft-reconfiguration enable` para aplicar cambios de filtros sin tumbar la sesión TCP/179.

```fortigate
config router prefix-list
    edit "PL_ANUNCIO_PROP"
        config rule
            edit 1
                set prefix 198.18.10.0 255.255.255.0
                unset ge
                unset le
            next
        end
    next
end

config router route-map
    edit "RM_EXPORT_ISP"
        config rule
            edit 1
                set match-ip-address "PL_ANUNCIO_PROP"
            next
        end
    next
end

config router bgp
    set as 65010
    set router-id 10.255.0.1
    config neighbor
        edit "203.0.113.1"
            set remote-as 65100
            set soft-reconfiguration enable
            set route-map-out "RM_EXPORT_ISP"
        next
    end
    config network
        edit 1
            set prefix 198.18.10.0 255.255.255.0
        next
    end
end
```

---

## 4. Policy-Based Routing (PBR) y Sus Requisitos Ocultos

Cuando necesitas desviar un flujo específico (por ejemplo, todo el tráfico HTTPS saliente de la subred `192.168.10.0/24` hacia el enlace secundario `port2`) sin alterar el enrutamiento general del resto de protocolos, se emplea **PBR (`config router policy`)**:

```fortigate
config router policy
    edit 1
        set input-device "port3"
        set src "192.168.10.0/255.255.255.0"
        set dst "0.0.0.0/0.0.0.0"
        set protocol 6
        set start-port 443
        set end-port 443
        set gateway 198.51.100.1
        set output-device "port2"
    next
end
```

> **Dos requisitos imprescindibles para que PBR funcione:**
> 1. **Debe existir una ruta activa en la FIB hacia el destino por `output-device` (o al menos validez RPF para el tráfico de retorno):** Si `port2` no tiene ninguna ruta por defecto en la FIB (por ejemplo, tenía `distance 20` frente a `distance 10` de `port1`), FortiGate ignorará la regla PBR o fallará RPF cuando regresen las respuestas del servidor por `port2`. Por eso la ruta estática de `port2` debe compartir `distance 10` con mayor `priority`.
> 2. **Debe existir una Firewall Policy que autorice `port3 -> port2`:** PBR únicamente modifica la decisión de enrutamiento; la inspección de seguridad y el NAT siguen dependiendo de `config firewall policy`.

---

## 5. Caso Práctico Resuelto: Diagnóstico de Adyacencia OSPF Bloqueada en `EXSTART`

**Escenario:** Dos FortiGates conectados a través de un túnel GRE/IPsec o enlace metro-ethernet establecen vecindad OSPF, pero `get router info ospf neighbor` muestra la sesión estancada indefinidamente en estado **`EXSTART/DR`** o **`EXCHANGE`** sin intercambiar rutas.

**Análisis técnico:** En la fase `EXSTART`, los vecinos negocian quién es Master/Slave e intercambian paquetes *Database Description (DBD)* que incluyen el campo **Interface MTU**. Si un extremo tiene MTU `1500` y el otro `1420` (frecuente sobre túneles IPsec o enlaces PPPoE), el vecino descarta el paquete DBD por discrepancia de MTU y la adyacencia nunca avanza a `FULL`.

**Verificación y remediación:**
1. Ejecutar `diagnose sniffer packet any "proto 89" 4 0 l` y `diagnose ip router ospf all enable` para observar el mensaje `OSPF DBD MTU mismatch`.
2. Ajustar la MTU de la interfaz en ambos extremos para que coincida o, en casos donde no pueda modificarse el enlace de transporte, configurar `set mtu-ignore enable` dentro de `config ospf-interface` en `config router ospf`.
3. Verificar convergencia completa a estado `Full` con `get router info ospf neighbor`.

---

## 6. Comandos Esenciales de Verificación RIB, FIB, OSPF, BGP y PBR

```fortigate
# 1. Consultar rutas activas (FIB), base completa (RIB) y ruta exacta para un destino
get router info routing-table all
get router info routing-table database
get router info routing-table details 8.8.8.8
get router info kernel

# 2. Inspeccionar estado de vecinos OSPF, base LSDB y resumen BGP
get router info ospf neighbor
get router info ospf interface
get router info bgp summary
get router info bgp neighbors 203.0.113.1 received-routes

# 3. Verificar reglas PBR activas y contadores de coincidencia
diagnose firewall proute list
```

**Salida comentada de `get router info routing-table all` (observa `distance` y `priority` en corchetes):**
```text
Codes: K - kernel, C - connected, S - static, R - RIP, B - BGP
       O - OSPF, IA - OSPF inter area
       * - candidate default

S*      0.0.0.0/0 [10/0] via 203.0.113.1, port1, [1/0]
                  [10/0] via 198.51.100.1, port2, [10/0]
S       10.0.0.0/8 [254/0] is a summary, Null
C       192.168.10.0/24 is directly connected, port3
```
Fíjate en cómo aparecen **ambas rutas por defecto** en la tabla activa (`[10/0]` es `[Distance/Metric]` y `[1/0]` frente a `[10/0]` al final de la línea es `[Priority/Weight]`), confirmando que ambas pasan RPF mientras `port1` (`priority 1`) cursa el tráfico saliente normal.

### Distancias Administrativas (AD) Predeterminadas en FortiOS
| Fuente de Ruta | AD Predeterminada | Uso Recomendado en Diseño |
| :--- | :--- | :--- |
| **Connected (`C`)** | `0` | Redes locales directamente configuradas en interfaces UP |
| **Static (`S`)** | `10` | Enlaces WAN por defecto, túneles VPN con `distance 10` |
| **eBGP (`B`)** | `20` | Intercambio de prefijos hacia proveedores ISP o SD-WAN BGP |
| **OSPF (`O`)** | `110` | Core campus LAN y túneles Hub-and-Spoke |
| **IS-IS (`i`)** | `115` | Backbone Service Provider o campus Fabric |
| **RIP (`R`)** | `120` | Entornos legacy pequeños |
| **Dynamic DHCP / PPPoE** | `5` (ajustable) | Asignación automática por módem/ISP |
| **iBGP (`B`)** | `200` | Propagación interna dentro del mismo Sistema Autónomo |
| **Blackhole / Summary** | `254` | Sumarización BGP y prevención de fugas RFC 1918 |

---

## Errores Comunes y Troubleshooting en Producción

1. **`reverse path check fail, drop` en `debug flow`:** Ocurre cuando llega tráfico por un enlace secundario cuya ruta no está activa en la FIB (típico cuando se usa distinta `distance` en lugar de distinta `priority`). **Solución:** Igualar `distance` y diferenciar por `priority`, o verificar rutas de retorno para subredes internas detrás de routers L3 en LAN.
2. **BGP establecido (`Established`) pero sin anunciar prefijos:** El prefijo declarado en `config network` dentro de `config router bgp` no coincide bit a bit con ninguna ruta en la RIB activa. **Solución:** Crear una ruta `blackhole` o estática exacta para el prefijo resumido que deseas anunciar.
3. **PBR ignora la regla configurada:** Falta ruta válida en FIB para la interfaz `output-device` o el tráfico coincide con una sesión antigua cacheada antes de crear la regla PBR. **Solución:** Validar `diagnose firewall proute list` y limpiar sesiones previas de ese flujo.
4. **Bucles o fugas RFC 1918 por Internet cuando cae un túnel VPN:** Sin ruta `blackhole` para `10.0.0.0/8` / `172.16.0.0/12` / `192.168.0.0/16`, al caer el túnel el paquete coincide con `0.0.0.0/0` y sale hacia el ISP. **Solución:** Mantener siempre rutas Blackhole con `distance 254`.

---

## Checklist de Dominio y Verificación Rápida

- [ ] Diferencias la **RIB** (`routing-table database`) de la **FIB** (`routing-table all` / `kernel`) y aplicas el orden LPM -> Distance -> Priority -> ECMP.
- [ ] Diseñas redundancia Dual-WAN con igual `distance` y distinta `priority` para preservar la validez de **RPF** en ambos enlaces.
- [ ] Configuras `link-monitor` y rutas **Blackhole** (`distance 254`) para prevenir fugas de subredes privadas ante caídas VPN.
- [ ] Despliegas **OSPFv2 multiárea** con `router-id`, `auto-cost-ref-bandwidth` e interfaces `passive` y **eBGP** con `prefix-list` y `route-map`.
- [ ] Aplicas **PBR** comprendiendo la exigencia de ruta FIB + Firewall Policy y diagnosticas fallos mediante `diagnose firewall proute list`.
