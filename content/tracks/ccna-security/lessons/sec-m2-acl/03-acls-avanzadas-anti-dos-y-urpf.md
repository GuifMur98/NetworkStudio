---
title: "ACLs Extendidas, Edge Filtering Anti-Spoofing (RFC 2827 / Bogons) y uRPF"
order: 3
duration: 45
objectives:
  - "Diseñar ACLs perimetrales de entrada y salida filtrando RFC 1918, bogons y puertos administrativos desde Internet."
  - "Implementar keyword 'established' / stateful filtering y logging acotado en ACLs Cisco IOS."
  - "Combinar ACLs con uRPF y mitigación básica frente a SYN Flood / ICMP Amplification."
examTopics: ["SEC-2.1", "SEC-2.2"]
lab: "sec-05-acl-borde"
quiz:
  - q: "¿Qué direcciones origen debe bloquear una ACL de entrada aplicada en la interfaz WAN hacia Internet según BCP 38 / RFC 2827?"
    options:
      - "Direcciones privadas RFC 1918, loopback 127.0.0.0/8, link-local 169.254.0.0/16, multicast y tus propias IPs públicas corporativas (anti-spoofing)"
      - "Únicamente la IP del servidor DNS público 8.8.8.8"
      - "Solo tráfico UDP puerto 443"
      - "Todas las IPs públicas de clientes externos"
    answer: 0
    explain: "Ningún paquete legítimo procedente de Internet debe llegar con tu propia IP origen, RFC 1918 o bloques bogon."
  - q: "¿Qué limitación importante tiene usar el parámetro 'established' en una ACL extendida stateless frente a un firewall stateful (ZPF/ASA/FortiGate)?"
    options:
      - "Solo comprueba flags TCP ACK/RST (fácil de falsificar por un atacante) y NO protege protocolos UDP/ICMP con tabla de sesiones"
      - "Cifra todas las sesiones automáticamente"
      - "Bloquea tráfico TCP 80 y 443"
      - "Consume mucha más memoria que una VPN"
    answer: 0
    explain: "Una ACL clásica con 'established' no rastrea estado de sesión ni números de secuencia TCP; para inspección real se requiere Zone-Based Firewall o NGFW."
  - q: "¿Por qué se desaconseja añadir la palabra clave 'log' en reglas deny/permit con altísimo volumen de paquetes en routers de borde?"
    options:
      - "Obliga a procesar esos paquetes por CPU (process switching) pudiendo saturar el router durante un escaneo o ataque DDoS"
      - "Desactiva el registro en Syslog"
      - "Borra la tabla ARP"
      - "Cierra las sesiones BGP"
    answer: 0
    explain: "Usar 'log' en tráfico masivo desvía paquetes desde el plano hardware CEF hacia la CPU; usa logging moderado o 'log-input' acotado."
  - q: "¿Qué verifica el parámetro 'object-group network' al diseñar ACLs grandes en IOS o ASA?"
    options:
      - "Permite agrupar decenas de subredes y puertos en objetos reutilizables reduciendo drásticamente líneas duplicadas en ACLs"
      - "Cambia el puerto SSH por defecto"
      - "Habilita OSPF automáticamente"
      - "Convierte ACLs estándar en DHCP"
    answer: 0
    explain: "Los object-groups facilitan mantener políticas empresariales complejas sin multiplicar reglas por cada par origen-destino."
---
## Para qué sirve este tema

Un router de borde expuesto a Internet recibe continuamente escaneos automatizados, paquetes con direcciones origen falsificadas y tráfico dirigido a puertos de gestión olvidados. Aplicar filtros **BCP 38 / RFC 2827 (Anti-Spoofing)** junto con **uRPF (Unicast Reverse Path Forwarding)** en la frontera WAN bloquea paquetes ilegítimos en el primer salto, reduce la superficie expuesta y evita que una red interna comprometida participe en ataques de amplificación DDoS hacia terceros.

## Filtrado Ingress, Egress y comparación entre ACL stateless y uRPF

Una política perimetral robusta combina reglas de entrada (`in`) y salida (`out`) con validación dinámica contra la tabla de enrutamiento (FIB/CEF):

| Mecanismo | Dirección y función | Ventaja operativa | Limitación técnica |
| :--- | :--- | :--- | :--- |
| **ACL Ingress (WAN in)** | Bloquea RFC 1918, bogons, IPs propias spoofed y gestión remota | Control granular por IP, protocolo y puerto TCP/UDP | Lista estática; requiere actualización si cambian los prefijos internos |
| **ACL Egress (WAN out)** | Solo permite salir tráfico con IP origen del bloque público propio | Impide que hosts internos infectados envíen paquetes spoofed (BCP 38) | No valida rutas asimétricas ni estado de sesión completo |
| **uRPF Strict Mode** | Exige que la IP origen sea alcanzable por la **misma interfaz** donde entra el paquete | Automático y dinámico al seguir la tabla CEF en hardware | Descarta tráfico válido si existe **enrutamiento asimétrico** multi-ISP |
| **uRPF Loose Mode** | Exige únicamente que la IP origen exista en la tabla FIB (cualquier interfaz salvo Null0) | Compatible con rutas asimétricas y múltiples enlaces WAN | Permite spoofing entre rutas válidas mientras exista ruta por defecto `0.0.0.0/0` |

Para que uRPF Strict o Loose mitigue bogons incluso existiendo una ruta por defecto, se suele combinar con rutas estáticas a `Null0` o con **RTBH (Remotely Triggered Black Hole)** sobre prefijos no asignados. En entornos con **NAT**, recuerda el orden de operaciones del router Cisco IOS: en entrada (`in`), la ACL se evalúa **antes** de traducir la IP destino (o de deshacer NAT); en salida (`out`), la ACL se evalúa **después** de que el NAT haya traducido la IP origen privada a la IP pública.

## Plantilla de ACL Perimetral Anti-Spoofing, Object-Groups y uRPF

El uso de **Object-Groups** evita duplicar líneas en políticas extensas y mejora la legibilidad en auditorías. Asimismo, conviene limitar las reglas con `log` para no desviar tráfico masivo de hardware (CEF) hacia la CPU (process switching).

```text
! Agrupación de bloques RFC 1918, Loopback, Link-Local y Multicast
object-group network OG_BOGONS_SPOOF
 10.0.0.0 255.0.0.0
 172.16.0.0 255.240.0.0
 192.168.0.0 255.255.0.0
 127.0.0.0 255.0.0.0
 169.254.0.0 255.255.0.0
 224.0.0.0 240.0.0.0
! Bloque público propio que nunca debe entrar desde Internet
 host 203.0.113.0 255.255.255.0

ip access-list extended ACL_WAN_IN
 remark 1. Bloquear spoofing de entrada (RFC 2827)
 deny   ip object-group OG_BOGONS_SPOOF any
 remark 2. Bloquear puertos administrativos desde Internet abierto
 deny   tcp any any eq telnet 22
 deny   udp any any eq snmp 161 162
 remark 3. Permitir servicios publicados en DMZ e IPsec
 permit tcp any host 203.0.113.10 eq www 443
 permit udp any host 203.0.113.1 eq isakmp non500-isakmp
 permit esp any host 203.0.113.1
 remark 4. Permitir retorno TCP (stateless; usar ZPF/NGFW para estado real)
 permit tcp any any established
 permit icmp any any echo-reply
 permit icmp any any time-exceeded
 deny   ip any any

ip access-list extended ACL_WAN_OUT
 remark BCP 38: solo permitir origen perteneciente al prefijo publico corporativo
 permit ip 203.0.113.0 0.0.0.255 any
 deny   ip any any

! Activación en interfaz WAN (requiere ip cef activo)
ip cef
interface GigabitEthernet0/0
 description Enlace_WAN_ISP
 ip address 203.0.113.1 255.255.255.252
 ip access-group ACL_WAN_IN in
 ip access-group ACL_WAN_OUT out
 ip verify unicast source reachable-via rx
```

Al verificar la efectividad del filtro en el router de borde, se comprueban los contadores de aciertos de la ACL y los descartes de uRPF por interfaz:

```text
R_EDGE# show access-lists ACL_WAN_IN
Extended IP access list ACL_WAN_IN
    10 deny ip object-group OG_BOGONS_SPOOF any (148 matches)
    20 deny tcp any any eq telnet 22 (312 matches)
    30 permit tcp any host 203.0.113.10 eq www 443 (4210 matches)
R_EDGE# show ip interface GigabitEthernet0/0 | include verify|drops
  IP verify source reachable-via RX
   19 verification drops
   0 suppressed verification drops
```

## Limitaciones de `established` y transición a inspección stateful

El parámetro `established` en `ACL_WAN_IN` únicamente verifica si los bits de control TCP **ACK (0x10)** o **RST (0x04)** están activados en la cabecera. Un atacante puede enviar paquetes TCP falsificados con el flag ACK en `1` y atravesar una ACL stateless para alcanzar puertos internos detrás del router. Además, `established` no existe para **UDP** ni para protocolos sin conexión. Por este motivo, en bordes corporativos reales la ACL stateless se utiliza como primera línea anti-spoofing y anti-DoS de bajo coste en hardware, delegando la inspección de sesión completa a un **Zone-Based Firewall**, **Cisco ASA/FTD** o **FortiGate**.

## Errores comunes

- **Activar `ip verify unicast source reachable-via rx` en enlaces Dual-Homed con dos ISPs:** con enrutamiento asimétrico descartará tráfico legítimo; usa Loose Mode (`reachable-via any`).
- **Colocar `deny ip any any log` en una interfaz WAN expuesta:** bajo escaneo masivo o SYN Flood fuerza *process switching* y satura la CPU.
- **Olvidar permitir sesiones eBGP (`tcp eq bgp`) o DNS** al aplicar `ACL_WAN_IN` sobre el enlace de peering.
- **Filtrar IPs privadas en `ACL_WAN_OUT` cuando el router hace NAT Overload en esa interfaz:** tras el NAT, los paquetes salen con IP pública y quedarían bloqueados.

## Checklist antes de avanzar

- [ ] Diferenciar los bloques que deben filtrarse en ingress (RFC 1918, bogons, IP propia) frente a egress (BCP 38).
- [ ] Elegir correctamente entre uRPF Strict (`rx`) y Loose (`any`) según exista o no enrutamiento asimétrico.
- [ ] Explicar por qué `established` no sustituye una tabla de estados stateful ni protege tráfico UDP.
- [ ] Verificar contadores de ACL y drops de uRPF con `show access-lists` y `show ip interface`.
