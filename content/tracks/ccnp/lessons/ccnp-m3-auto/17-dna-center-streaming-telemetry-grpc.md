---
title: "Cisco Catalyst Center (DNA), RESTCONF/YANG y Streaming Telemetry (gRPC)"
order: 17
duration: 45
objectives:
  - "Integrar dispositivos IOS XE mediante modelos de datos OpenConfig/IETF YANG usando NETCONF y RESTCONF."
  - "Comparar SNMP Polling tradicional frente a Model-Driven Telemetry (MDT) Push por gRPC."
examTopics: ["ENCOR-5.1", "ENCOR-5.2", "ENCOR-5.3"]
lab: "ccnp-44-c8000v-restconf-yang-telemetry"
quiz:
  - q: "¿Qué ventaja fundamental tiene Model-Driven Telemetry (Push gRPC) sobre SNMP Get/Walk clásico en redes de gran escala?"
    options:
      - "El dispositivo transmite métricas estructuradas automáticamente por suscripción sin sobrecargar el CPU con polling"
      - "Usa SNMPv1 en texto plano"
      - "Solo funciona por puerto serial consola"
      - "Elimina la necesidad de enlaces IP"
    answer: 0
    explain: "El modelo Push (Dial-Out/Dial-In gRPC sobre Protobuf/JSON) escala a miles de interfaces sin tormentas de peticiones SNMP Get."
  - q: "¿Qué puerto HTTPS estándar y verbo HTTP emplea RESTCONF para consultar el estado operacional definido en un módulo YANG?"
    options:
      - "HTTPS 443 con GET sobre /restconf/data/..."
      - "SSH 830 con get-config RPC XML"
      - "TCP 161"
      - "UDP 514"
    answer: 0
    explain: "RESTCONF adapta NETCONF a HTTP/HTTPS estándar (GET/POST/PUT/PATCH/DELETE) soportando JSON o XML."
  - q: "¿Qué lenguaje de modelado de datos define la estructura, tipos y restricciones (config vs operational state) usados por NETCONF y RESTCONF?"
    options:
      - "YANG (Yet Another Next Generation)"
      - "HTML5"
      - "CSV"
      - "BGP Route-Map"
    answer: 0
    explain: "YANG (RFC 6020 / 7950) define esquemas jerárquicos estándar (IETF, OpenConfig, Cisco-IOS-XE-native)."
  - q: "¿Qué plataforma centraliza Cisco Plug-and-Play (PnP), Assurance y diseño SD-Access mediante APIs Intent-Based?"
    options:
      - "Cisco Catalyst Center (antes DNA Center)"
      - "VPCS"
      - "TFTP32"
      - "Syslogd"
    answer: 0
    explain: "Cisco Catalyst Center automatiza aprovisionamiento PnP, inventario, políticas TrustSec/SDA y telemetría Assurance vía REST API."
---
## Para qué sirve este tema

Gestionar manualmente decenas de switches Catalyst, controladores inalámbricos 9800 y routers de borde WAN mediante CLI no escala ante cambios frecuentes de seguridad, actualizaciones de software o resolución de incidentes intermitentes. **Cisco Catalyst Center** (anteriormente Cisco DNA Center) introduce el paradigma **Intent-Based Networking (IBN)** traduciendo políticas de negocio en configuraciones automatizadas y auditoría continua **Assurance**. Al mismo tiempo, **IOS-XE** expone APIs basadas en modelos **YANG** mediante **RESTCONF**, **NETCONF** y **Streaming Telemetry (gRPC / gNMI)** para integrar cualquier plataforma Cisco con pipelines modernos de observabilidad (Prometheus, InfluxDB, Grafana) y automatización DevOps.

## Cisco Catalyst Center: arquitectura, PnP, Assurance y APIs

**Cisco Catalyst Center** actúa como el controlador central de gestión y analítica del campus empresarial y SD-Access. Sus flujos de trabajo clave en el examen ENCOR (`5.1 – 5.3`) incluyen:
- **Design & Policy:** define la jerarquía de sitios (Áreas, Edificios, Pisos), servidores globales (DNS, NTP, Syslog, AAA/ISE), pools IP y políticas de red/segmentación TrustSec.
- **Provisioning & Plug-and-Play (PnP):** permite desplegar switches o routers nuevos directamente desde caja (*Zero-Touch*). Al encender, el equipo obtiene IP por DHCP (Opción `43` o registro DNS `pnpserver`), contacta a Catalyst Center por HTTPS `443` y descarga automáticamente su imagen IOS-XE validada y su plantilla de configuración.
- **Assurance (Telemetría e IA):** recolecta métricas continuas vía Streaming Telemetry, SNMP, NetFlow, Syslog e información inalámbrica del WLC 9800 para calcular un **Health Score** por cliente, dispositivo y aplicación, correlacionando causas raíz de fallos (por ejemplo, caída de DHCP o interferencia RF) mediante *Machine Learning*.
- **Intent API & Event Notifications:** Catalyst Center expone una completa **REST API** (`https://<dnac>/dna/intent/api/v1/...`) autenticada mediante token JWT (`POST /dna/system/api/v1/auth/token`) que permite consultar topologías, lanzar diagnósticos *Path Trace* o disparar webhooks ante alertas críticas.

## Programabilidad en IOS-XE con RESTCONF y gRPC Streaming Telemetry

| Mecanismo en IOS-XE | Puerto / Transporte | Formato de carga | Propósito principal |
| :--- | :--- | :--- | :--- |
| **RESTCONF** | HTTPS `443` (HTTP/1.1 o HTTP/2) | JSON / XML (`application/yang-data+json`) | Leer o modificar configuración y estado YANG mediante verbos HTTP estándar |
| **NETCONF** | SSH `830` | XML | Transacciones atómicas multi-configuración con datastore `candidate` |
| **gRPC Dial-Out MDT** | TCP / TLS (`57500` típico) sobre HTTP/2 | **`encode-kvgpb`** (Protobuf) o JSON | El router **empuja** telemetría periódica o `on-change` hacia un colector externo |
| **gNMI (gRPC Network Mgmt Interface)** | HTTP/2 + TLS (`9339` / `57400`) | Protobuf / JSON IETF | Estándar OpenConfig unificado para `Capabilities`, `Get`, `Set` y `Subscribe` |

En **Model-Driven Telemetry (MDT)** de IOS-XE, cada suscripción (`telemetry ietf subscription <id>`) combina cuatro parámetros críticos:
1. **`encoding`:** `encode-kvgpb` (Key-Value Google Protocol Buffers, altamente comprimido y binario para alto rendimiento) o `encode-json`.
2. **`stream`:** `yang-push` para consultar cualquier XPath del árbol YANG operativo.
3. **`filter xpath`:** ruta exacta del nodo YANG a monitorear (por ejemplo `/interfaces-ios-xe-oper:interfaces/interface/statistics` o `/bgp-ios-xe-oper:bgp-state-data/neighbors/neighbor`).
4. **`update-policy` y `receiver`:** cadencia `periodic <centisegundos>` (ej. `500` = 5 s) o `on-change`, junto con la IP y puerto del colector con protocolo `grpc-tcp` o `grpc-tls`.

## Configuración de RESTCONF, gRPC Telemetry y consulta API real

```text
! --- Habilitar APIs programaticas en Cisco Catalyst 8000v / CSR1000v ---
ip http secure-server
ip http authentication local
restconf
netconf-yang
!
! --- Suscripcion gRPC Streaming Telemetry (Dial-Out cada 5 segundos) ---
telemetry ietf subscription 101
 encoding encode-kvgpb
 filter xpath /ietf-interfaces:interfaces-state/interface/statistics
 source-address 10.90.0.1
 stream yang-push
 update-policy periodic 500
 receiver ip address 10.90.0.10 57500 protocol grpc-tcp
```

A continuación, ejemplos reales desde Linux usando `curl` tanto para autenticar contra la REST API de **Cisco Catalyst Center** como para consultar estadísticas de interfaces directamente contra un router IOS-XE vía **RESTCONF**:

```bash
# 1. Obtener token X-Auth-Token en Cisco Catalyst Center
curl -k -X POST https://sandboxdnac.cisco.com/dna/system/api/v1/auth/token \
  -u "devnetuser:Cisco123!" \
  -H "Content-Type: application/json"

# 2. Consultar inventario de dispositivos en Catalyst Center usando el token
curl -k -X GET https://sandboxdnac.cisco.com/dna/intent/api/v1/network-device \
  -H "X-Auth-Token: <JWT_TOKEN>"

# 3. Consultar interfaces operativas directo en IOS-XE via RESTCONF
curl -k -u admin:Cisco123! \
  -H "Accept: application/yang-data+json" \
  https://10.90.0.1/restconf/data/ietf-interfaces:interfaces-state
```

Para comprobar en el propio router IOS-XE el estado de la suscripción gRPC y confirmar que el colector recibe paquetes sin errores de conexión:

```text
C8K-1# show telemetry ietf subscription all
C8K-1# show telemetry internal connection
```

## Errores comunes

- Configurar `update-policy periodic 500` creyendo que representa `500 milisegundos`: en IOS-XE, el temporizador `periodic` de `yang-push` se expresa en **centisegundos** (`500` = `5 segundos`; `100` = `1 segundo`).
- Escribir un `filter xpath` incorrecto o perteneciente a un módulo YANG de configuración cuando se busca estado operativo: el router mostrará la suscripción en estado `Invalid` en `show telemetry ietf subscription all`.
- Enviar peticiones hacia la API de Catalyst Center pasando el usuario y contraseña en cada llamada `GET /network-device` en vez de solicitar primero el token temporal mediante `POST /dna/system/api/v1/auth/token` e incluir la cabecera `X-Auth-Token`.
- Habilitar `restconf` sin encender `ip http secure-server` o sin `ip http authentication local` (o AAA): el puerto HTTPS `443` permanecerá cerrado o rechazará las credenciales de administrador.

## Checklist antes de avanzar

- [ ] Explicar el flujo **Plug-and-Play (PnP)**, **Assurance** y las **Intent APIs** dentro de Cisco Catalyst Center.
- [ ] Habilitar `restconf`, `netconf-yang` y una suscripción `telemetry ietf subscription` con filtro XPath válido en IOS-XE.
- [ ] Diferenciar `encode-kvgpb` (Protobuf compacto) de `JSON` y recordar que `periodic` se mide en **centisegundos**.
- [ ] Verificar la conexión activa hacia el colector gRPC con `show telemetry ietf subscription all` y `show telemetry internal connection`.
