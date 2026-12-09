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

En sucursales conectadas a un proveedor principal (Fibra) y un enlace secundario (4G/5G o segundo ISP), un enlace Ethernet hacia un módem u ONT puede permanecer físicamente `up/up` incluso cuando el proveedor pierde conectividad aguas arriba. Si el router conserva la ruta estática hacia ese módem, se produce un **agujero negro silencioso (blackholing)**. Para resolverlo, las **Rutas Estáticas Flotantes** combinadas con **IP SLA** y objetos **Track** automatizan la conmutación hacia el enlace secundario, mientras que los protocolos **FHRP (First-Hop Redundancy Protocol)** eliminan el punto único de fallo en la puerta de enlace de la LAN.

## 1. Rutas Estáticas Flotantes, IP SLA y Objetos Track

La **Distancia Administrativa (AD)** determina la prioridad de una fuente de enrutamiento (menor valor = mayor confiabilidad). Una ruta estática estándar posee `AD = 1`, EIGRP interno `AD = 90`, OSPF `AD = 110` e iBGP `AD = 200`.

- Para crear una **ruta estática flotante** detrás de una ruta por defecto primaria (`AD = 1`), se asigna una `AD` superior (por ejemplo, `250`).
- Para crear una ruta flotante detrás de **OSPF (`110`)**, basta con usar `AD = 120` o `200`.
- Mientras la ruta primaria esté activa y su sonda **IP SLA** alcance el destino monitoreado, la ruta flotante permanece oculta fuera de la tabla de enrutamiento (RIB).
- En cuanto falla la sonda IP SLA (por ejemplo, 3 pings consecutivos sin respuesta), el objeto `track` pasa de estado `Up` a `Down`, el router retira al instante la ruta primaria de la RIB e instala la ruta flotante de respaldo.

```text
[ R1 Sucursal ] ──(Gi0/0 Fibra: AD 1 + Track 10)──> [ ONT ISP-1 ] ──X── (Caída en core ISP)
       │
       └──(Gi0/1 LTE/ISP-2: Ruta Flotante AD 250)──> [ Router ISP-2 ] ──> Internet
```

```cisco
! 1. Sonda IP SLA que envía ICMP Echo a 8.8.8.8 cada 5 segundos (timeout 2000 ms)
R1(config)# ip sla 10
R1(config-ip-sla)# icmp-echo 8.8.8.8 source-interface GigabitEthernet0/0
R1(config-ip-sla-echo)# timeout 2000
R1(config-ip-sla-echo)# frequency 5
R1(config-ip-sla-echo)# exit
R1(config)# ip sla schedule 10 life forever start-time now

! 2. Objeto Track con histéresis (delay) para evitar oscilaciones (flapping)
R1(config)# track 10 ip sla 10 reachability
R1(config-track)# delay down 10 up 30
R1(config-track)# exit

! 3. Ruta primaria monitoreada + Ruta flotante de respaldo IPv4 e IPv6
R1(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1 track 10
R1(config)# ip route 0.0.0.0 0.0.0.0 198.51.100.1 250
R1(config)# ipv6 route ::/0 2001:db8:2::1 250
```

> **Buena práctica operativa:** Nunca apuntes la sonda IP SLA a la IP del módem local; hazlo hacia un punto aguas arriba confiable del ISP o un servidor externo, y asegura una ruta estática `/32` fija hacia el objetivo sondeado (si no se usa `source-interface`) para evitar que la sonda se reencamine por el enlace de respaldo.

## 2. Redundancia de Primer Salto: HSRP, VRRP y GLBP

Los hosts finales suelen admitir un único **Default Gateway** en su configuración IP. Los protocolos FHRP permiten que dos o más routers compartan una **IP virtual (VIP)** y una **MAC virtual**, asumiendo el respaldo de forma transparente en segundos si cae el router primario.

| Protocolo | Propietario | Modo de Operación | Multicast IPv4 | MAC Virtual |
| :--- | :--- | :--- | :--- | :--- |
| **HSRPv1** | Cisco | Active / Standby | `224.0.0.2` (UDP 1985) | `0000.0c07.acXX` |
| **HSRPv2** | Cisco | Active / Standby | `224.0.0.102` (UDP 1985) | `0000.0c9f.fXXX` |
| **VRRP v2/v3** | Estándar IETF (RFC 5798) | Master / Backup | `224.0.0.18` (IP Proto 112) | `0000.5e00.01XX` |
| **GLBP** | Cisco | **Activo / Activo** (1 AVG + hasta 4 AVF) | `224.0.0.102` (UDP 3222) | `0007.b400.XXYY` |

### Detalles clave de operación FHRP:
- **HSRP (Hot Standby Router Protocol):** El router con mayor **prioridad** (por defecto `100`, desempate por IP física más alta) se convierte en **Active**. Por defecto envía `Hello` cada `3 s` y declara caído al vecino tras `10 s` (Hold timer). Para que el router primario recupere su rol Active al volver tras una falla, debe configurarse **`preempt`**.
- **VRRP:** Estándar abierto interoperable entre Cisco, Juniper o FortiGate. El router **Master** puede compartir su propia IP física como VIP (prioridad `255`), y `preempt` viene habilitado por defecto.
- **GLBP (Gateway Load Balancing Protocol):** Un **AVG (Active Virtual Gateway)** responde las peticiones ARP de los clientes entregando distintas MAC virtuales pertenecientes a hasta 4 **AVFs (Active Virtual Forwarders)**, logrando balanceo de tráfico real en la LAN.

```cisco
! Configuración HSRPv2 en R1 (Router Active con seguimiento WAN)
R1(config)# interface GigabitEthernet0/1
R1(config-if)# ip address 192.168.10.2 255.255.255.0
R1(config-if)# standby version 2
R1(config-if)# standby 10 ip 192.168.10.1
R1(config-if)# standby 10 priority 110
R1(config-if)# standby 10 preempt
R1(config-if)# standby 10 track 10 decrement 20
```
Si la sonda `track 10` cae, la prioridad de R1 baja de `110` a `90`; al tener R2 prioridad `100` con `preempt`, R2 toma el rol Active sin interrumpir la sesión de los clientes LAN.

## 3. Verificación y Diagnóstico de Conmutación

```cisco
! Verificar estado de las sondas IP SLA y sus objetos Track asociados
R1# show ip sla statistics
R1# show track 10

! Confirmar qué ruta ocupa actualmente la RIB (primaria vs flotante)
R1# show ip route static

! Auditar estado Active/Standby, VIP, MAC virtual y preemption en HSRP
R1# show standby brief
```

## Errores comunes

- **Omitir `standby <grupo> preempt` en HSRP**: Sin `preempt`, cuando el router primario se recupera después de un fallo o tras recuperar su objeto `track`, permanecerá en estado `Standby` indefinidamente mientras el secundario siga encendido.
- **Configurar un decremento insuficiente en `track`**: Si R1 tiene prioridad `120`, R2 tiene `100` y se configura `decrement 15`, la prioridad de R1 cae a `105`, que sigue siendo mayor que `100` y no provocará el cambio a R2.
- **Usar la IP local del módem en IP SLA**: Si se hace ping al módem Ethernet en lugar de un destino remoto real, una caída de fibra en la red del proveedor no será detectada por la sonda.

## Checklist antes de avanzar

- [ ] Configuro sondas `ip sla` combinadas con objetos `track` y rutas estáticas flotantes.
- [ ] Entiendo la diferencia operativa entre HSRPv1, HSRPv2, VRRP y GLBP (Active/Standby vs Activo/Activo).
- [ ] Calculo correctamente la prioridad HSRP resultante tras un evento `track decrement`.
- [ ] Verifico conmutaciones reales con `show track`, `show ip sla statistics` y `show standby brief`.
