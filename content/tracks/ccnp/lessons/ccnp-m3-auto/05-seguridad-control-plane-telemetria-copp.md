---
title: "Control Plane Policing (CoPP), RBAC CLI, NetFlow Flexible y SPAN/ERSPAN"
order: 5
duration: 45
objectives:
  - "Proteger la CPU del router frente a ataques DoS con políticas CoPP diferenciando BGP/OSPF de tráfico desconocido."
  - "Implementar acceso administrativo granular mediante Role-Based CLI Access Views."
  - "Configurar espejo de tráfico con SPAN, RSPAN y ERSPAN para inspección forense remota."
examTopics: ["ENCOR-4.1", "ENCOR-5.1"]
lab: "ccnp-40-copp-urpf-bgp-hardening"
quiz:
  - q: "En el diseño de CoPP (Control Plane Policing), ¿qué debe ocurrir con protocolos de enrutamiento legítimos como BGP/OSPF frente a tráfico ICMP o desconocido dirigido al router?"
    options:
      - "BGP/OSPF tienen clases dedicadas con tasa garantizada/permitida antes que una clase restrictiva para ICMP/undesirable o default"
      - "Todo tráfico hacia el router se bloquea por igual"
      - "CoPP solo filtra tráfico en tránsito entre hosts"
      - "OSPF siempre va en la última clase con drop"
    answer: 0
    explain: "Si limitas todo el control-plane sin separar clases críticas, una inundación ICMP podría tirar adyacencias BGP/OSPF."
  - q: "¿Qué variante de SPAN encapsula tramas reflejadas dentro de paquetes IP/GRE para enviarlas a través de una red L3 hacia un analizador remoto?"
    options:
      - "ERSPAN (Encapsulated Remote SPAN)"
      - "Local SPAN"
      - "RSPAN VLAN-only"
      - "Private VLAN"
    answer: 0
    explain: "Local SPAN y RSPAN operan dentro de switches L2/trunks; ERSPAN cruza dominios enrutados L3 vía túneles GRE."
  - q: "¿Qué requisito previo exige habilitar Role-Based CLI Views ('parser view') en Cisco IOS?"
    options:
      - "Habilitar AAA ('aaa new-model') y autenticarse primero en la vista root ('enable view')"
      - "Borrar la startup-config"
      - "Configurar MPLS LDP"
      - "Desactivar SSH"
    answer: 0
    explain: "Las vistas CLI se crean únicamente desde la root view ('enable view') tras activar aaa new-model."
  - q: "¿Qué ventaja aporta Flexible NetFlow (FNF) respecto a NetFlow v5 clásico?"
    options:
      - "Soporta IPv6, VLAN, campos personalizados mediante flow record definidos por usuario y exportación NetFlow v9/IPFIX"
      - "Solo monitoriza IPv4 ICMP"
      - "Sustituye al switch L2"
      - "Guarda PCAPs completos en flash"
    answer: 0
    explain: "FNF separa Flow Record, Flow Exporter y Flow Monitor permitiendo elegir exactamente qué campos IPv4/IPv6/L2 exportar."
---
## Para qué sirve este tema

En routers de núcleo y borde, el tráfico en tránsito se conmuta en hardware (CEF/TCAM) sin usar la CPU. Sin embargo, cualquier paquete dirigido a una IP propia del router —SSH, BGP, OSPF, ICMP, SNMP o paquetes con TTL expirado— sube al **Plano de Control (CPU)**. Una inundación ICMP o TCP SYN contra la interfaz WAN puede saturar la CPU al 100 % y derribar todas las adyacencias de red. Combinar **CoPP (Control Plane Policing)**, **Role-Based CLI Access**, **Flexible NetFlow** y **SPAN/RSPAN/ERSPAN** protege la CPU, restringe privilegios administrativos y aporta visibilidad forense completa.

## Protección con CoPP, uRPF y Role-Based CLI Views

**CoPP** aplica políticas MQC (`class-map`, `policy-map`, `police`) sobre la interfaz lógica `control-plane` en sentido `input`, estratificando el tráfico de mayor a menor prioridad:
1. **Enrutamiento crítico:** BGP (TCP `179`), OSPF (IP `89`), EIGRP (IP `88`), BFD y HSRP/VRRP con tasas amplias (`conform-action transmit exceed-action transmit` o límite alto) para jamás romper adyacencias bajo ráfagas legítimas.
2. **Gestión autorizada:** SSH, SNMP, NTP y TACACS+ únicamente desde la subred del NOC.
3. **Tráfico diagnóstico (ICMP / TTL-Expired):** limitado estrictamente (ej. `64 kbps`, `exceed-action drop`) para tolerar `ping`/`traceroute` sin permitir *flooding*.
4. **`class-default`:** tráfico desconocido o fragmentos IP recortados al mínimo.

En las interfaces WAN físicas se añade **uRPF (Unicast Reverse Path Forwarding)** para descartar IP spoofing en el borde: modo estricto (`rx`) en enlaces únicos simétricos y modo *loose* (`any`) en bordes multihomed asimétricos.

Para limitar comandos ejecutables sin dar privilegio `15` completo, **Role-Based CLI Access (Parser Views)** exige activar `aaa new-model`, entrar en Root View con `enable view` y definir vistas `parser view <nombre>` con listas `commands exec include ...` (combinables en una `superview`).

## Visibilidad: Flexible NetFlow vs SPAN / RSPAN / ERSPAN

| Tecnología | Qué exporta / copia | Alcance y transporte | Uso recomendado |
| :--- | :--- | :--- | :--- |
| **Flexible NetFlow (FNF)** | Metadatos de flujo (IPs, puertos, bytes, DSCP, interfaces) | **UDP (NetFlow v9 / IPFIX)** hacia colector | Auditoría de ancho de banda, *top talkers* y anomalías |
| **Local SPAN** | Copia íntegra de tramas L2 | **Mismo switch** hacia puerto monitor local | Captura directa en campo con sniffer |
| **RSPAN** | Copia íntegra de tramas L2 | **Varios switches L2** vía VLAN `remote-span` en trunks | Centralizar capturas de acceso hacia distribución/core |
| **ERSPAN** | Tramas encapsuladas en **IP + GRE** | **Redes enrutadas L3 / WAN** hacia IP del sensor | Captura remota forense desde sucursales hacia el SOC |

## Configuración y verificación en Cisco IOS-XE

```text
! --- 1. CoPP Estratificado ---
ip access-list extended ACL_COPP_ROUTING
 permit tcp any eq bgp any
 permit tcp any any eq bgp
 permit ospf any any
!
ip access-list extended ACL_COPP_ICMP
 permit icmp any any
!
class-map match-all CM_COPP_ROUTING
 match access-group name ACL_COPP_ROUTING
class-map match-all CM_COPP_ICMP
 match access-group name ACL_COPP_ICMP
!
policy-map PM_COPP_EDGE
 class CM_COPP_ROUTING
  police 2000000 64000 conform-action transmit exceed-action transmit
 class CM_COPP_ICMP
  police 64000 8000 conform-action transmit exceed-action drop
 class class-default
  police 128000 16000 conform-action transmit exceed-action drop
!
control-plane
 service-policy input PM_COPP_EDGE
!
! --- 2. Role-Based CLI View y ERSPAN hacia SOC ---
aaa new-model
parser view NOC_READONLY
 secret C1scoView2026!
 commands exec include show ip interface
 commands exec include show bgp
!
monitor session 1 type erspan-source
 source interface GigabitEthernet0/1 both
 no shutdown
 destination
  erspan-id 10
  ip address 10.99.0.50
  origin ip address 10.255.0.1
```

Auditoría de descartes CoPP, sesiones de espejo y caché de flujos NetFlow:

```text
R1# show policy-map control-plane
R1# show monitor session 1
R1# show flow monitor MON_FNF cache format table
```

## Dimensionamiento de Token Bucket en CoPP (`Bc` / `Be`) y Flexible NetFlow Completo

En las políticas **CoPP**, el comando `police <CIR> <Bc>` emplea un algoritmo **Token Bucket**:
- **`CIR` (*Committed Information Rate*):** Tasa media sostenida en bits por segundo admitida hacia la CPU.
- **`Bc` (*Normal Burst*):** Ráfaga máxima en **bytes** permitida instantáneamente. Como regla operativa en Cisco IOS-XE, suele dimensionarse como $Bc = \frac{\text{CIR (bps)}}{8} \times 0.25$ (o al menos suficiente para alojar las tramas máximas de BGP/OSPF). Un `Bc` demasiado pequeño provocará falsos descartes de paquetes grandes de sincronización DBD/Update aunque el tráfico promedio esté por debajo del CIR.

### Configuración Integral de Flexible NetFlow v9 / IPFIX
A diferencia de NetFlow clásico (`ip flow ingress`), **Flexible NetFlow** separa explícitamente el registro de campos (`flow record`), el destino colector (`flow exporter`) y el motor en ejecución (`flow monitor`):

```text
flow record REC_CORP_V4
 match ipv4 protocol
 match ipv4 source address
 match ipv4 destination address
 match transport source-port
 match transport destination-port
 collect counter bytes long
 collect counter packets long
 collect timestamp sys-uptime first
 collect timestamp sys-uptime last
!
flow exporter EXP_SIEM
 destination 10.99.0.50
 source Loopback0
 transport udp 2055
 export-protocol netflow-v9
 template data timeout 60
!
flow monitor MON_FNF
 record REC_CORP_V4
 exporter EXP_SIEM
 cache timeout active 60
 cache timeout inactive 15
!
interface GigabitEthernet0/0
 ip flow monitor MON_FNF input
 ip flow monitor MON_FNF output
```

En escenarios de auditoría remota entre sucursales separadas por WAN, **ERSPAN** encapsula las tramas L2 capturadas en el origen dentro de cabeceras **IP + GRE (Protocolo 47)** con identificador `erspan-id`, entregándolas directamente al analizador central del SOC sin requerir troncales L2 extendidos ni VLANs `remote-span`.

## Errores comunes

- Limitar `class-default` con un `police` bajo sin separar antes BGP/OSPF/BFD en su propia clase: cualquier tormenta ICMP tirará los protocolos de enrutamiento.
- Usar **uRPF Strict (`rx`)** en bordes con dos ISPs y ruteo asimétrico: descartará paquetes legítimos que entran por el ISP secundario; debe usarse **uRPF Loose (`any`)**.
- Crear una `parser view` sin autenticarse primero en la Root View mediante `enable view`.
- Configurar **RSPAN** sin declarar la VLAN con el comando `remote-span`, provocando aprendizaje erróneo de MACs e inundación en la red L2.

## Checklist antes de avanzar

- [ ] Estructurar una política **CoPP** que proteja `class-default` e ICMP manteniendo protegidos BGP/OSPF/BFD.
- [ ] Elegir entre **uRPF Strict** y **uRPF Loose** según la simetría de rutas de entrada y salida.
- [ ] Configurar una vista **Role-Based CLI** validando `aaa new-model` y `enable view`.
- [ ] Diferenciar **Flexible NetFlow**, **Local SPAN**, **RSPAN** y **ERSPAN (GRE)**.
