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

En arquitecturas empresariales reales, **FortiGate** forma vecindades **OSPF** con el Core Switch Cisco interno y sesiones **eBGP** hacia uno o más proveedores WAN. Dominar esta interoperabilidad evita asimetrías bloqueadas por RPF.

## 1. Equivalencias Cisco IOS vs FortiOS en Routing

| Operación | Cisco IOS | FortiOS CLI |
| :--- | :--- | :--- |
| Tabla de ruteo | `show ip route` | `get router info routing-table all` |
| Vecinos OSPF | `show ip ospf neighbor` | `get router info ospf neighbor` |
| Resumen BGP | `show ip bgp summary` | `get router info bgp summary` |
| Prefijos anunciados BGP | `show ip bgp neighbors x.x.x.x advertised-routes` | `get router info bgp neighbors x.x.x.x advertised-routes` |

## 2. Ejemplo eBGP en FortiOS hacia ISP Cisco

```fortios
config router bgp
    set as 65100
    set router-id 1.1.1.1
    config neighbor
        edit "203.0.113.1"
            set remote-as 65001
        next
    end
    config network
        edit 1
            set prefix 10.10.0.0 255.255.0.0
        next
    end
end
```

## 3. RPF Check y Rutas Duales

Si existen dos enlaces WAN y el tráfico entra por `port1` mientras la única ruta hacia el origen apunta a `port2`, el check **RPF (Reverse Path Forwarding)** de FortiGate descartará el paquete. Mantén distancias iguales + prioridad distinta cuando busques failover limpio con rutas activas en RIB.

## Errores comunes

- Declarar una red en `config network` BGP que no existe exactamente en `get router info routing-table all`.
- Olvidar crear la **Firewall Policy** que autoriza los flujos tras levantar OSPF/BGP.

## Checklist antes de avanzar

- [ ] Verificar OSPF `Full` y BGP `Established` desde `get router info`.
- [ ] Asegurar coincidencia entre rutas RIB y políticas de firewall.
- [ ] Entender cómo evitar descartes por RPF en enlaces múltiples.
