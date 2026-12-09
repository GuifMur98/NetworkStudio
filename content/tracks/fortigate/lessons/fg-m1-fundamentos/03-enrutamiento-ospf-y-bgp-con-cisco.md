---
title: "Enrutamiento Dinámico en FortiGate: OSPF y eBGP Interoperando con Cisco IOS"
order: 3
duration: 45
objectives:
  - "Configurar OSPFv2 en FortiGate formando adyacencia estable con routers Cisco IOS."
  - "Implementar eBGP en FortiOS anunciando prefijos corporativos hacia ISPs."
  - "Prevenir bloqueos por Reverse Path Forwarding (RPF) en topologías con múltiples rutas."
examTopics: ["FG-2.1", "FG-2.2"]
lab: "fg-10-fortigate-ebgp-isp"
quiz:
  - q: "Para que FortiGate forme adyacencia OSPF con Cisco IOS, ¿qué parámetros deben coincidir?"
    options:
      - "Área OSPF, máscara de subred del enlace, timers Hello/Dead, MTU y autenticación"
      - "Únicamente hostname"
      - "Solo el router-id idéntico"
      - "Número de licencia idéntico"
    answer: 0
    explain: "FortiOS sigue el estándar RFC 2328 OSPFv2 igual que Cisco IOS."
  - q: "¿Por qué FortiGate puede descartar tráfico silenciosamente en topologías con rutas asimétricas aunque exista Firewall Policy permitida?"
    options:
      - "Por la verificación Reverse Path Forwarding (RPF) cuando no hay ruta válida de retorno por la interfaz entrante"
      - "Porque OSPF bloquea ICMP"
      - "Porque no soporta /30"
      - "Porque falta servidor DHCP"
    answer: 0
    explain: "FortiOS ejecuta RPF Check en el primer paquete; sin ruta activa hacia la IP origen por esa interfaz, el tráfico cae."
  - q: "¿Qué comando CLI muestra vecinos BGP y estado en FortiOS?"
    options:
      - "get router info bgp summary"
      - "show ip bgp summary"
      - "diagnose firewall bgp list"
      - "execute bgp neighbor show"
    answer: 0
    explain: "En FortiOS las consultas operativas de enrutamiento comienzan con 'get router info ...'."
  - q: "¿Qué condición requiere BGP en FortiGate para anunciar un prefijo listado en 'config network'?"
    options:
      - "Que la ruta exacta exista en la tabla de ruteo (RIB) activa del FortiGate"
      - "Que exista un VIP con esa red"
      - "Que tenga DHCP activo"
      - "Ninguna condición"
    answer: 0
    explain: "Igual que Cisco IOS, BGP solo anuncia prefijos que existen exactamente en la RIB activa."
---
## Para qué sirve este tema

En topologías empresariales multi-vendor, **FortiGate** suele formar adyacencias **OSPF** hacia el Core Switch o router Cisco interno para aprender decenas de VLANs dinámicamente, y sesiones **eBGP** hacia uno o varios ISPs para anunciar bloques IP públicos y automatizar el failover WAN. A diferencia de un router puro, FortiGate combina la tabla de ruteo dinámica con un motor stateful que ejecuta **Reverse Path Forwarding (RPF)** y exige políticas explícitas para autorizar los flujos enrutados.

## 1. Interoperabilidad Cisco IOS vs FortiOS en Routing

FortiOS implementa los estándares abiertos OSPFv2 (RFC 2328) y BGP-4 (RFC 4271), interoperando sin restricciones propietarias con routers Cisco IOS/IOS-XE. Sin embargo, los comandos de configuración (`config router ...`) y de consulta (`get router info ...`) difieren por completo de Cisco IOS.

| Operación operativa | Cisco IOS CLI | FortiOS 7.x CLI |
| :--- | :--- | :--- |
| Consultar tabla de rutas (RIB) | `show ip route` | `get router info routing-table all` |
| Consultar tabla FIB (kernel) | `show ip cef` | `get router info kernel` |
| Verificar vecinos OSPF | `show ip ospf neighbor` | `get router info ospf neighbor` |
| Ver base LSDB OSPF | `show ip ospf database` | `get router info ospf database brief` |
| Resumen de vecinos BGP | `show ip bgp summary` | `get router info bgp summary` |
| Rutas anunciadas a un peer BGP | `show ip bgp neighbors IP advertised-routes` | `get router info bgp neighbors IP advertised-routes` |

## 2. Configuración OSPFv2 y eBGP con Equipos Cisco

Para alcanzar el estado `Full` en **OSPFv2** entre FortiGate y Cisco IOS deben coincidir el **Area ID**, la **máscara de subred**, los timers **Hello/Dead**, el **MTU** y la autenticación. En enlaces punto a punto `/30`, configurar `set network-type point-to-point` evita la elección innecesaria de DR/BDR y acelera la convergencia.

En **eBGP**, igual que en Cisco IOS, **FortiGate solo anuncia un prefijo listado bajo `config network` si esa red y máscara exactas existen activas en la RIB (`get router info routing-table all`)**. Si necesitas anunciar un bloque `/22` sumarizado cuando internamente solo existen `/24`, crea una ruta estática hacia `blackhole` para inyectar ese resumen en la RIB. Mediante `config router route-map`, `prefix-list` y `aspath-list` puedes manipular `local-preference` o `as-path` prepending.

```text
config router ospf
    set router-id 10.255.255.1
    config area
        edit 0.0.0.0
        next
    end
    config ospf-interface
        edit "OSPF_CORE"
            set interface "port2"
            set network-type point-to-point
        next
    end
    config network
        edit 1
            set prefix 10.10.0.0 255.255.255.252
            set area 0.0.0.0
        next
    end
end

config router static
    edit 10
        set dst 198.51.100.0 255.255.252.0
        set blackhole enable
        set distance 254
    next
end

config router bgp
    set as 65100
    set router-id 198.51.100.1
    set ebgp-multipath enable
    config neighbor
        edit "203.0.113.1"
            set remote-as 65001
            set route-map-in "RM_ISP1_IN"
            set route-map-out "RM_ISP1_OUT"
        next
    end
    config network
        edit 1
            set prefix 198.51.100.0 255.255.252.0
        next
    end
end
```

## 3. Verificación RPF (Reverse Path Forwarding) y Rutas Asimétricas

Uno de los fallos más habituales al combinar FortiGate con enlaces duales es el descarte silencioso por **RPF (anti-spoofing)**. Cuando llega un paquete por `port1` con IP origen `X`, FortiOS verifica si existe una ruta de retorno hacia `X` por `port1`:

- **Modo `feasible` (por defecto):** El check pasa si existe **cualquier ruta activa en la RIB** hacia el origen por la interfaz entrante, aunque tenga mayor `priority` (peor preferencia). Para mantener ambas rutas activas en RIB en enlaces redundantes, configura **igual `distance`** y **distinta `priority`** (o usa ECMP/SD-WAN).
- **Modo `strict` (`set strict-src-check enable`):** Exige que la mejor ruta única en la FIB coincida con la interfaz entrante. Si usas rutas con distinta `distance` (10 y 20), la ruta secundaria ni siquiera entra en RIB y cualquier paquete que llegue por el segundo enlace caerá con `reverse path check fail, drop`.

## 4. Manipulación de Atributos BGP (`Route-Map`, `Prefix-List`) y Diagnóstico Dual

Al publicar prefijos públicos hacia dos ISPs distintos mediante eBGP, FortiGate utiliza `config router prefix-list` y `config router route-map` con lógica equivalente a Cisco IOS: aplicar **Local Preference** más alto en sentido entrante para elegir por dónde sale la empresa, y **AS-Path Prepending** en sentido saliente hacia el ISP secundario para influir en el tráfico de retorno entrante:

```text
config router route-map
    edit "RM_ISP2_OUT"
        config rule
            edit 1
                set set-aspath "65100 65100 65100"
            next
        end
    next
end

# Verificacion rapida de tabla OSPF/BGP y sesiones desde FortiOS CLI
get router info routing-table ospf
get router info routing-table bgp
get router info ospf neighbor
get router info bgp summary
```

> **Matiz clave de redistribución entre FortiGate y Cisco:** Cuando redistribuyas rutas estáticas o conectadas dentro de OSPF o BGP en FortiOS (`config redistribute "connected"` / `"static"`), aplica siempre un `route-map` para evitar anunciar subredes de gestión local hacia el proveedor o el núcleo corporativo.

## Errores comunes

- Declarar un prefijo en `config network` de BGP sin comprobar que exista exactamente igual en `get router info routing-table all`.
- Configurar rutas redundantes con diferente `distance` esperando tráfico entrante simultáneo por ambos ISPs, provocando descartes RPF en el enlace secundario.
- Olvidar que aprender rutas OSPF/BGP **no autoriza el tráfico**: siguen siendo obligatorias las `Firewall Policies` correspondientes.
- Desajustar el `network-type` OSPF entre Cisco y FortiGate, alcanzando estado `FULL` pero sin instalar rutas en RIB.

## Checklist antes de avanzar

- [ ] Confirmar vecinos OSPF `Full` y peers BGP `Established` con `get router info`.
- [ ] Garantizar la existencia exacta en RIB (o `blackhole`) de los prefijos anunciados en BGP.
- [ ] Configurar distancias iguales con distinta prioridad para prevenir bloqueos RPF en enlaces múltiples.
- [ ] Validar que las Firewall Policies autorizan el tráfico entre las subredes aprendidas.
