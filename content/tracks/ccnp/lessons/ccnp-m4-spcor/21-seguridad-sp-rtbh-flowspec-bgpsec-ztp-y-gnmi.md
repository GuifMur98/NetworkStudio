---
title: "Seguridad Service Provider: RTBH, BGP Flowspec, BGPsec, Seguridad LDP, Secure ZTP y gNMI"
order: 21
duration: 50
objectives:
  - "Mitigar ataques DDoS volumétricos en redes de operador utilizando Remotely Triggered Black Hole (RTBH) origen/destino y BGP Flowspec (AFI 1 SAFI 133)."
  - "Fortalecer el plano de control inter-AS e intra-AS mediante RPKI/ROA, BGPsec (AS_PATH signing) y protección LDP (MD5 TCP y filtrado de etiquetas)."
  - "Automatizar el despliegue inicial seguro y la telemetría de operadores mediante Secure ZTP (SZTP) y gRPC/gNMI Dial-In/Dial-Out con mTLS."
examTopics: ["SPCOR-1.5.d-f", "SPCOR-1.7.c", "SPCOR-5.6", "SPCOR-5.7"]
lab: "ccnp-53-cef-pbr-ptp-y-bgp-flowspec-rtbh"
quiz:
  - q: "¿Cómo logra RTBH (Remotely Triggered Black Hole) descartar tráfico DDoS en todos los routers de borde del ISP instantáneamente?"
    options:
      - "Un router trigger anuncia el prefijo atacado por iBGP con una community acordada, y los bordes reescriben el NEXT_HOP hacia una IP dummy enrutada a Null0."
      - "Apaga las interfaces físicas de todos los peers eBGP."
      - "Redirige todo el tráfico BGP a través de un túnel GRE hacia el cliente atacado."
      - "Activa Spanning Tree en los enlaces WAN MPLS."
    answer: 0
    explain: "Al asociar la community RTBH (o well-known 65535:666 en peering) mediante un route-map hacia Null0, CEF descarta los paquetes en hardware en todos los PEs de ingreso."
  - q: "¿Qué diferencia a BGP Flowspec (RFC 8955) frente a RTBH tradicional al mitigar un ataque DDoS?"
    options:
      - "RTBH solo funciona en IPv6 y Flowspec solo en IPv4."
      - "RTBH descarta todo el tráfico hacia la IP víctima, mientras Flowspec permite reglas granulares L3/L4 (ej. solo UDP puerto 53 o rate-limit) sin apagar el servicio legítimo."
      - "Flowspec cifra todos los paquetes con IPsec ESP."
      - "Flowspec requiere acceso físico por puerto consola en cada router."
    answer: 1
    explain: "BGP Flowspec propaga tuplas de filtrado L3/L4 (origen, destino, protocolo, puertos, tamaño) para aplicar drop, rate-limit o redirect-vrf quirúrgicamente."
  - q: "¿Qué garantiza BGPsec (RFC 8205) adicionalmente respecto a RPKI Origin Validation (ROA)?"
    options:
      - "Aumenta el tamaño de la tabla RIB a 2 millones de rutas."
      - "Firma criptográficamente cada salto del atributo AS_PATH mediante certificados del router, impidiendo ataques de secuestro de ruta mediante falsificación de AS_PATH."
      - "Reemplaza el protocolo TCP por UDP para sesiones eBGP."
      - "Elimina el requisito de asignar direcciones IP en enlaces P2P."
    answer: 1
    explain: "ROA valida únicamente el AS de origen; BGPsec extiende la firma criptográfica a toda la secuencia de ASes en el AS_PATH."
  - q: "¿Qué diferencia operativa existe entre telemetría gNMI Dial-In y Dial-Out?"
    options:
      - "En Dial-In el colector inicia la conexión gRPC hacia el router; en Dial-Out el router inicia la sesión hacia el colector."
      - "Dial-In usa SNMPv1 y Dial-Out usa Syslog UDP."
      - "Dial-Out no soporta cifrado TLS."
      - "Dial-In solo transmite configuraciones y nunca contadores operativos."
    answer: 0
    explain: "En Dial-In el servidor colector se conecta al puerto gRPC/gNMI del router (Subscribe); en Dial-Out es el router el que empuja streams hacia el colector."
---
## Para qué sirve este tema

Un Service Provider opera bajo amenaza constante de ataques DDoS terabit-scale, secuestros de prefijos BGP (*route hijacking*), inyección de etiquetas MPLS no autorizadas y comprometer miles de dispositivos durante su provisión inicial. El blueprint **SPCOR (`350-501`)** exige dominar la defensa del plano de datos (**RTBH**, **BGP Flowspec**), el blindaje del plano de control (**RPKI/BGPsec**, **seguridad LDP**) y la automatización moderna de ciclo de vida (**Secure ZTP** y **gNMI**).

## Mitigación DDoS de Operador: RTBH y BGP Flowspec (`SPCOR 1.5.d`)

### Destination-Based y Source-Based RTBH
**RTBH (*Remotely Triggered Black Hole*)** permite que un servidor/router central (*Trigger*) ordene a todos los routers de borde (*Edge/PE*) descartar tráfico en milisegundos aprovechando el motor **CEF**:
1. Cada router de borde tiene preconfigurada una ruta estática para una IP ficticia no usada hacia `Null0` (ej. `ip route 192.0.2.1 255.255.255.255 Null0`).
2. Cuando la IP `198.51.100.50/32` sufre un ataque masivo que satura el enlace hacia el cliente, el *Trigger* anuncia `198.51.100.50/32` por iBGP etiquetado con una *community* dedicada (por ejemplo la community estándar de peering **BLACKHOLE `65535:666`**, RFC 7999).
3. Un `route-map` de entrada en los bordes detecta `65535:666`, fija `set ip next-hop 192.0.2.1` y mantiene prioridad alta (`local-preference`). CEF descarta en hardware todo paquete dirigido a la víctima antes de que cruce el backbone.
4. **Source-Based RTBH:** combina la misma técnica con **uRPF Loose (`ip verify unicast source reachable-via any`)**; si el router anuncia la IP atacante como `Null0`, uRPF descarta automáticamente cualquier paquete cuyo **origen** sea esa IP aunque vaya dirigido a cualquier víctima legítima.

### BGP Flowspec (`RFC 8955 / 8956`)
La gran limitación de RTBH es que desconecta por completo a la víctima. **BGP Flowspec (AFI `1` / SAFI `133` IPv4, SAFI `134` VPNv4)** soluciona este problema distribuyendo reglas de firewall dinámicas vía BGP. Cada NLRI Flowspec puede filtrar por prefijo destino/origen, protocolo L4, puertos, flags TCP, longitud de paquete o DSCP, y ejecutar acciones mediante *Extended Communities*:
- **`traffic-rate 0`:** descarta únicamente el tráfico coincidente (drop quirúrgico).
- **`traffic-rate <bps>`:** aplica *policing* de ancho de banda al flujo anómalo.
- **`redirect <RT>`:** desvía el tráfico sospechoso hacia una VRF de limpieza (*Scrubbing Center*) para inspección profunda y reinyección limpia.

```text
! Ejemplo en Cisco IOS de receptor RTBH con community RFC 7999 (65535:666)
ip route 192.0.2.254 255.255.255.255 Null0
!
ip bgp-community new-format
ip community-list standard CL-BLACKHOLE permit 65535:666
!
route-map RM-RTBH-IN permit 10
 match community CL-BLACKHOLE
 set local-preference 500
 set ip next-hop 192.0.2.254
!
route-map RM-RTBH-IN permit 20
```

## Blindaje de BGP y LDP: RPKI, BGPsec y Label Filtering (`SPCOR 1.5.e-f`, `1.7.c`)

| Tecnología de Seguridad | Plano que protege | Amenaza mitigada | Mecanismo técnico |
| :--- | :--- | :--- | :--- |
| **RPKI / ROA (Origin Validation)** | BGP Inter-AS | Anuncios accidentales o maliciosos de prefijos desde un ASN no autorizado | Valida prefijo + longitud máxima + ASN origen contra certificados RPKI mediante caché RTR (`Valid / Invalid / NotFound`) |
| **BGPsec (RFC 8205)** | BGP Inter-AS (`AS_PATH`) | Falsificación de rutas (*AS_PATH spoofing* / *route leaks* dirigidos) | Cada AS firma criptográficamente (ECDSA P-256) el salto actual más el AS siguiente dentro del atributo `BGPsec_Path` |
| **LDP Session MD5 / GTSM** | Plano de control MPLS | Suplantación de sesiones TCP `646` e inyección de etiquetas falsas | Autenticación TCP MD5 (`mpls ldp neighbor ... password`) y *Generalized TTL Security Mechanism* (`TTL=255`) |
| **LDP Label Filtering** | Plano de datos MPLS | Expansión innecesaria de FECs o etiquetas hacia Loopbacks no autorizados | `mpls ldp advertise-labels` / `accept-labels` restringido mediante `prefix-list` únicamente a `/32` de PEs y Ps |

## Secure Zero-Touch Provisioning (SZTP, RFC 8572) (`SPCOR 5.6`)

Desplegar cientos de routers de acceso por camión resulta inviable si requieren configuración manual. **SZTP** automatiza el arranque de equipos vírgenes de fábrica de forma autenticada:
1. El equipo arranca sin configuración y obtiene IP + opciones DHCP (`Option 143` IPv6 / `Option 136` o DNS) apuntando a un **Bootstrap Server**.
2. Establece una sesión **TLS/HTTPS mutua** autenticando su identidad de hardware inmutable mediante **IDevID (IEEE 802.1AR)** grabado en chip TPM/SUDI de fábrica, y valida la firma del Bootstrap Server.
3. Descarga artefactos firmados criptográficamente (**Conveyed Information**): imagen IOS-XR/XE verificada, configuración inicial y claves de gestión SSH/gNMI, completando el aprovisionamiento sin intervención humana ni exposición a servidores falsos.

## Telemetría Streaming: gRPC y gNMI (`SPCOR 5.7`)

El sondeo clásico SNMP cada 5 minutos es ciego ante microrráfagas y sobrecarga la CPU del router al serializar tablas MIB masivas. **gNMI (*gRPC Network Management Interface*)** utiliza **HTTP/2 + Protocol Buffers (Protobuf)** sobre **TLS mutuo (mTLS)** para transportar tanto configuración (`Set`/`Get`) como telemetría continua (`Subscribe`) basada en modelos **OpenConfig / YANG**:

- **Dial-In (`gNMI Subscribe`):** El colector externo (ej. Telegraf / Cisco Crosswork) abre la conexión TLS hacia el puerto TCP del router (`57400`/`9339`) y solicita suscripciones *sample* (periódicas cada N segundos) u *on-change* (evento inmediato si cae una interfaz o vecino BGP).
- **Dial-Out (`Telemetry MDT`):** El router inicia proactivamente la conexión gRPC hacia el colector centralizado, simplificando despliegues detrás de NAT o firewalls sin abrir puertos entrantes en los equipos de red.

```text
! Ejemplo conceptual de telemetría gRPC Dial-Out en Cisco IOS-XR
telemetry model-driven
 destination-group DG-COLLECTOR
  address-family ipv4 10.250.0.10 port 57500
   encoding self-describing-gpb
   protocol grpc tls-hostname collector.sp.local
 !
 sensor-group SG-BGP-IFACE
  sensor-path Cisco-IOS-XR-ipv4-bgp-oper:bgp/instances/instance/instance-active/default-vrf/neighbors
  sensor-path openconfig-interfaces:interfaces/interface/state/counters
 !
 subscription SUB-CORE
  sensor-group-id SG-BGP-IFACE sample-interval 10000
  destination-id DG-COLLECTOR
```

## Errores comunes

- **Activar `ip route <next-hop-rtbh> Null0` olvidando fijar `set ip next-hop` en el `route-map`:** los prefijos atacados se aprenden por BGP con su next-hop normal y siguen inundando al cliente afectado.
- **Aplicar RTBH sin filtrar longitudes `/32` salientes en eBGP:** anunciar rutas `/32` negras sin autorización hacia proveedores *upstream* puede ser ignorado por filtros de tamaño mínimo (`/24`) o provocar rechazo de sesión BGP.
- **Desplegar RPKI rechazando rutas `NotFound` (`Unknown`):** hoy un porcentaje relevante de prefijos en Internet aún carece de ROAs; la política estándar segura descarta **`Invalid`** y acepta `Valid` y `NotFound` (dando mayor preferencia a `Valid`).
- **Configurar LDP MD5 solo en un extremo del enlace:** la sesión TCP `646` jamás establecerá al fallar la validación de opción TCP 19 en los paquetes SYN.

## Checklist antes de avanzar

- [ ] Diseño filtrado rápido DDoS con **RTBH** (destino y origen + uRPF) y **BGP Flowspec** (`drop`, `rate-limit`, `redirect`).
- [ ] Diferencio el alcance de **RPKI/ROA** frente a **BGPsec**, así como **LDP MD5** y filtrado de etiquetas (`/32` only).
- [ ] Explico el flujo de arranque autenticado con **IDevID/TPM** en **Secure ZTP (RFC 8572)**.
- [ ] Contrasto telemetría **gNMI Dial-In** frente a **Dial-Out** usando Protobuf, YANG/OpenConfig y mTLS.
