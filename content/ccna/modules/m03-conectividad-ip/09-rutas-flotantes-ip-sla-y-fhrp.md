---
title: "Rutas Estáticas Flotantes, IP SLA y Comparativa FHRP (HSRP/VRRP/GLBP)"
order: 9
duration: 45
objectives:
  - "Configurar rutas estáticas flotantes (Floating Static Routes) manipulando la Distancia Administrativa para conmutación ante fallos (Topic 3.2)."
  - "Implementar sondas IP SLA combinadas con objetos Track para detectar caídas de conectividad más allá del enlace físico directo."
  - "Comparar los protocolos de redundancia de primer salto HSRP, VRRP y GLBP."
examTopics: ["3.2", "3.2.d", "3.5"]
lab: "lab-30-rutas-flotantes-y-sla"
quiz:
  - q: "¿Cuál es la Distancia Administrativa (AD) predeterminada de una ruta estática en Cisco IOS, y qué valor debe configurarse en una ruta estática flotante de respaldo respecto a OSPF?"
    options:
      - "Predeterminada: 1. Para actuar como respaldo detrás de OSPF (AD 110), debe configurarse con AD mayor a 110 (por ejemplo, 120 o 250)."
      - "Predeterminada: 10. Debe configurarse con AD 5."
      - "Predeterminada: 20. Debe configurarse con AD 1."
      - "Predeterminada: 90. Debe configurarse con AD 100."
    answer: 0
    explain: "Una ruta estática tiene AD=1. Para permanecer inactiva (flotando fuera de la RIB) mientras el enlace principal u OSPF (AD 110) esté vivo, su AD debe ser estrictamente superior (ej. 120 ó 254)."
  - q: "¿Por qué una ruta por defecto con siguiente salto hacia un módem/ONT ISP puede NO retirarse de la tabla de enrutamiento aunque el ISP pierda conectividad a Internet?"
    options:
      - "Porque el cable Ethernet local hacia el módem sigue en estado up/up aunque el salto aguas arriba del ISP esté caído; IP SLA resuelve esto sondeando una IP remota real."
      - "Porque el comando 'ip route' desactiva ARP automáticamente."
      - "Porque los routers Cisco nunca eliminan rutas estáticas aunque la interfaz física pase a down/down."
      - "Porque OSPF bloquea el retiro de rutas estáticas."
    answer: 0
    explain: "Si la interfaz física Ethernet hacia el equipo del ISP permanece UP, la ruta estática sigue instalada. Asociar 'ip route ... track <n>' a una sonda IP SLA ICMP detecta fallos remotos y retira la ruta."
  - q: "¿Cuál de los siguientes protocolos FHRP es estándar abierto (IETF RFC 5798) y cuál ofrece balanceo de carga nativo entre múltiples gateways activos?"
    options:
      - "VRRP es estándar abierto IETF; GLBP (propietario Cisco) realiza balanceo de carga activo-activo usando múltiples AVFs."
      - "HSRP es estándar abierto IETF; VRRP realiza balanceo de carga entre 4 gateways activos."
      - "GLBP es estándar abierto; HSRP usa UDP 520."
      - "Todos los FHRP son estándares abiertos."
    answer: 0
    explain: "HSRP y GLBP son propietarios de Cisco; VRRP es estándar abierto. Además, HSRP y VRRP operan en modo Activo/Standby, mientras GLBP reparte tráfico mediante Virtual MACs distintas (hasta 4 AVFs)."
  - q: "¿Cuál es la dirección IPv4 multicast utilizada por HSRPv2?"
    options:
      - "224.0.0.102 (UDP puerto 1985)"
      - "224.0.0.2 (UDP puerto 1985)"
      - "224.0.0.18"
      - "224.0.0.5"
    answer: 0
    explain: "HSRPv1 usa 224.0.0.2, HSRPv2 usa 224.0.0.102 y VRRP utiliza 224.0.0.18 (protocolo IP 112)."
---

## Para qué sirve este tema

En sucursales conectadas a un proveedor principal (Fibra) y un enlace secundario (4G/5G o segundo ISP), las **Rutas Estáticas Flotantes** combinadas con **IP SLA** garantizan alta disponibilidad automática sin depender de BGP en el lado del cliente.

## 1. Rutas Estáticas Flotantes (Floating Static Routes)

La **Distancia Administrativa (AD)** mide la confiabilidad de una fuente de enrutamiento (menor valor = mayor prioridad).
- Ruta estática estándar: `AD = 1`.
- Si creamos una ruta por defecto principal con `AD = 1` y una secundaria con `AD = 250`:
  - Mientras el enlace principal esté activo, la ruta con `AD = 1` ocupa la tabla de enrutamiento (RIB). La ruta con `AD = 250` **no aparece en `show ip route`**.
  - Si falla el enlace principal o cae la sonda **IP SLA**, la ruta primaria se retira y el router instala al instante la ruta flotante de respaldo.

```cisco
! 1. Sonda IP SLA que hace ping a 8.8.8.8 cada 5 segundos
ip sla 10
 icmp-echo 8.8.8.8 source-interface GigabitEthernet0/0
 frequency 5
ip sla schedule 10 life forever start-time now

! 2. Objeto Track vinculado a la sonda
track 10 ip sla 10 reachability

! 3. Ruta primaria monitoreada + Ruta flotante de respaldo (AD 250)
ip route 0.0.0.0 0.0.0.0 203.0.113.1 track 10
ip route 0.0.0.0 0.0.0.0 198.51.100.1 250
```

## 2. Comparativa Oficial de Protocolos FHRP

| Protocolo | Propietario | Modo Operación | Multicast IPv4 | MAC Virtual |
| :--- | :--- | :--- | :--- | :--- |
| **HSRPv1** | Cisco | Active / Standby | `224.0.0.2` | `0000.0c07.acXX` |
| **HSRPv2** | Cisco | Active / Standby | `224.0.0.102` | `0000.0c9f.fXXX` |
| **VRRP** | Estándar IETF | Master / Backup | `224.0.0.18` | `0000.5e00.01XX` |
| **GLBP** | Cisco | **Activo / Activo** (1 AVG + hasta 4 AVF) | `224.0.0.102` | `0007.b400.XXYY` |

## 3. Verificación y Diagnóstico de Conmutación

```cisco
! Verificar estado de las sondas IP SLA y sus objetos Track asociados
Router# show ip sla statistics
Router# show track 10

! Confirmar qué ruta ocupa actualmente la RIB (primaria vs flotante)
Router# show ip route static
Router# show standby brief
```

> **Tip de Examen:** En HSRP con Track (`standby 10 track 1 decrement 20`), asegúrate de habilitar `standby 10 preempt` en el router primario para que retome automáticamente el rol Active cuando el enlace WAN principal vuelva a subir.
