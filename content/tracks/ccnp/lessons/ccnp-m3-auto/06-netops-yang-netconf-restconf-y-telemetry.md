---
title: "Programabilidad CCNP: Modelos YANG, NETCONF, RESTCONF y Streaming Telemetry"
order: 6
duration: 50
objectives:
  - "Leer esquemas de datos YANG distinguiendo módulos estándar (IETF/OpenConfig) frente a nativos Cisco."
  - "Realizar operaciones transaccionales candidate/running mediante NETCONF (SSH 830) y RESTCONF (HTTPS 443)."
  - "Comparar SNMP Polling clásico frente a Model-Driven Telemetry (gRPC / gNMI push)."
examTopics: ["ENCOR-6.1", "ENCOR-6.2"]
lab: "ccnp-22-netconf-restconf-yang"
quiz:
  - q: "¿Qué ventaja transaccional ofrece NETCONF ('candidate datastore' + '<commit/>') frente al envío de líneas CLI por SSH?"
    options:
      - "Permite validar sintaxis y aplicar cambios atómicamente con rollback automático si un paso falla antes de confirmar"
      - "No requiere SSH ni autenticación"
      - "Envía datos en JSON sin XML"
      - "Solo consulta estadísticas de interfaz"
    answer: 0
    explain: "NETCONF soporta datastores separados (<running>, <candidate>, <startup>) y bloqueos (<lock>) garantizando cambios todo-o-nada."
  - q: "¿Qué tecnología sustituye al sondeo periódico SNMP ('pull') enviando métricas continuas de sub-segundo desde el router ('push') usando modelos YANG?"
    options:
      - "Model-Driven Streaming Telemetry (ej. gRPC / gNMI / dial-out)"
      - "TFTP Boot"
      - "RIPng"
      - "CDP v2"
    answer: 0
    explain: "Streaming Telemetry usa suscripciones gRPC/gNMI o NETCONF push entregando datos estructurados en segundos/milisegundos sin saturar CPU con SNMP walks."
  - q: "¿Qué representa la hoja 'config false' dentro de un módulo de datos YANG?"
    options:
      - "Datos de estado operativo de solo lectura (ej. contadores de interfaz, estado de vecino BGP)"
      - "Variables editables de configuración"
      - "Un error de compilación YAML"
      - "Deshabilitación permanente del puerto"
    answer: 0
    explain: "YANG distingue nodos 'config true' (lectura/escritura) frente a 'config false' (telemetría/estado operativo read-only)."
  - q: "¿Qué familia de modelos YANG multi-vendor impulsan operadoras y proveedores cloud para evitar depender de CLI o MIBs propietarias?"
    options:
      - "OpenConfig e IETF"
      - "ASN.1 SNMPv1 únicamente"
      - "VTPv2"
      - "NetBIOS"
    answer: 0
    explain: "OpenConfig e IETF ofrecen modelos YANG estandarizados independientes del fabricante (Cisco, Juniper, Arista)."
---
## Para qué sirve este tema

Configurar cientos de routers simulando pulsaciones CLI sobre SSH (*screen scraping*) resulta frágil: cualquier cambio menor de sintaxis deja los cambios a medias sin rollback. En CCNP ENCOR (`350-401`), la automatización profesional **NetOps / Model-Driven Programmability** sustituye el texto plano por modelos de datos formales **YANG**, protocolos programáticos transaccionales (**NETCONF** y **RESTCONF**) y telemetría continua por empuje (**Streaming Telemetry**) en reemplazo del sondeo SNMP tradicional.

## Anatomía de modelos YANG y comparativa de protocolos

**YANG (RFC 7950)** es un lenguaje de modelado independiente del protocolo que define con precisión la jerarquía, los tipos de datos, las validaciones (`must`, `when`, `range`) y las restricciones de configuración y estado operativo de un equipo de red. Sus tres fuentes principales son los estándares abiertos **IETF** (`ietf-interfaces`, `ietf-routing`), los modelos multi-vendor impulsados por operadores cloud **OpenConfig** (`openconfig-interfaces`, `openconfig-bgp`) y los modelos **Nativos** que exponen el 100 % de las funciones propietarias de la plataforma (`Cisco-IOS-XE-native`).

Dentro de un módulo `.yang`, el árbol se organiza mediante cuatro bloques estructurales: **`container`** (nodo agrupador sin valor propio), **`list`** (colección repetible indexada por una clave única `key`, como el nombre de interfaz), **`leaf`** (dato escalar terminal tipado) y **`leaf-list`** (arreglo de valores escalares). Todo nodo distingue entre **`config true`** (parámetros editables de lectura/escritura) frente a **`config false`** (datos operacionales de solo lectura como contadores de tráfico o estado de adyacencias BGP).

| Dimensión | NETCONF (RFC 6241) | RESTCONF (RFC 8040) | Streaming Telemetry (gRPC / gNMI) |
| :--- | :--- | :--- | :--- |
| **Transporte y puerto** | **SSH** TCP **`830`** | **HTTPS** TCP **`443`** | **HTTP/2 + TLS** (`57400`/`57500`/`9339`) |
| **Codificación** | **XML** | **JSON** o **XML** | **GPB (Protobuf)** / KV-GPB / JSON |
| **Datastores** | `running`, **`candidate`**, `startup` | Datastore unificado (`running` / operativo) | Suscripciones operacionales |
| **Transaccionalidad** | **Completa** (`<lock>`, `<edit-config>`, `<validate>`, `<commit/>`) | Por petición HTTP (`PATCH`, `PUT`, `POST`, `DELETE`) | N/A (telemetría o `Set` en gNMI) |
| **Uso óptimo** | Cambios complejos atómicos con rollback | Microservicios web, Postman y `curl` | Recolección masiva sub-segundo (*push*) |

La fortaleza clave de **NETCONF** radica en sus datastores separados (`running`, `candidate` y `startup`): un orquestador puede bloquear el candidato con `<lock>`, enviar varios cambios mediante `<edit-config>`, validar todo el árbol YANG con `<validate>` y aplicar de forma atómica con `<commit/>` (o usar `confirmed-commit` para que el router ejecute rollback automático si pierde gestión tras el cambio). Por su parte, **RESTCONF** mapea operaciones CRUD directamente a verbos HTTP (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) sobre rutas URI como `/restconf/data/` y `/restconf/operations/`.

## SNMP Polling (Pull) frente a Streaming Telemetry (Push)

El sondeo periódico **SNMP Get/Walk (Pull)** cada 5 minutos satura la CPU del plano de control en árboles MIB planos, genera tráfico de consulta repetitivo y oculta micro-ráfagas de pérdida ocurridas entre intervalos de sondeo. **Model-Driven Streaming Telemetry (Push)** mantiene una suscripción gRPC/gNMI sobre HTTP/2 donde el router transmite de forma continua únicamente los nodos YANG solicitados hacia el colector:
- **Periodic:** envío cada intervalo fijo en centisegundos o segundos (por ejemplo `500` centisegundos = `5 segundos`).
- **On-Change:** envío inmediato dirigido por eventos en el instante en que cambia una hoja crítica (por ejemplo, caída de interfaz o cambio de estado en un vecino BGP).
- **Dial-Out vs Dial-In:** en *Dial-Out*, el router inicia la conexión gRPC hacia el colector (como Telegraf o Cisco Catalyst Center); en *Dial-In*, el colector se conecta al router y abre la suscripción gNMI.

## Ejemplo práctico en IOS-XE, NETCONF y RESTCONF

```text
! --- Habilitar NETCONF-YANG y RESTCONF en Cisco IOS-XE ---
ip http secure-server
ip http authentication local
netconf-yang
restconf
```

Operación NETCONF `<edit-config>` hacia `candidate` y consulta RESTCONF equivalente con `curl`:

```text
<rpc message-id="101" xmlns="urn:ietf:params:xml:ns:netconf:base:1.0">
  <edit-config>
    <target><candidate/></target>
    <config>
      <interfaces xmlns="urn:ietf:params:xml:ns:yang:ietf-interfaces">
        <interface>
          <name>Loopback50</name>
          <description>Creada por NETCONF</description>
          <type xmlns:ianaift="urn:ietf:params:xml:ns:yang:iana-if-type">ianaift:softwareLoopback</type>
          <enabled>true</enabled>
        </interface>
      </interfaces>
    </config>
  </edit-config>
</rpc>
```

```bash
curl -k -u admin:Cisco123! \
  -H "Accept: application/yang-data+json" \
  https://192.168.10.1/restconf/data/ietf-interfaces:interfaces/interface=GigabitEthernet1
```

## Suscripciones Streaming Telemetry (MDT) y Códigos HTTP en RESTCONF

En plataformas Cisco IOS-XE, la telemetría dirigida por modelos (**MDT**) se configura mediante bloques `telemetry ietf subscription` apuntando a un XPath del esquema YANG y al colector gRPC destino (ej. TIG Stack: Telegraf + InfluxDB + Grafana):

```text
telemetry ietf subscription 101
 encoding encode-kvgpb
 filter xpath /interfaces-ios-xe-oper:interfaces/interface/statistics
 source-address 10.255.0.1
 stream yang-push
 update-policy periodic 500
 receiver ip address 10.99.0.50 57500 protocol grpc-tcp
```
Observa `update-policy periodic 500` (500 centisegundos = 5 segundos); si se requiere notificación instantánea ante cambios BGP o caída de enlaces se reemplaza por `update-policy on-change`.

### Matriz Rápida de Códigos de Respuesta RESTCONF
| Código HTTP | Significado en RESTCONF | Causa Habitual |
| :---: | :--- | :--- |
| **`200 OK` / `201 Created`** | Lectura o creación exitosa | `GET` válido o `POST` creando recurso nuevo |
| **`204 No Content`** | Mutación exitosa sin cuerpo | `PATCH`, `PUT` o `DELETE` completado correctamente |
| **`400` / `405`** | Sintaxis YANG errónea o método no válido | Escribir en hoja `config false` o tipo de dato inválido |
| **`409 Conflict`** | El recurso ya existe | Intentar crear vía `POST` un elemento con `key` duplicada |
| **`415 Unsupported Media Type`** | Cabecera incorrecta | Usar `application/json` en vez de `application/yang-data+json` |

## Errores comunes

- Ejecutar `PUT` o `PATCH` en RESTCONF sobre nodos marcados como `config false` (ej. estadísticas de interfaz): el router responderá `400 Bad Request` o `405 Method Not Allowed`.
- Enviar `Content-Type: application/json` en lugar de `application/yang-data+json`, provocando error `415 Unsupported Media Type`.
- Exponer `netconf-yang` y `restconf` sin restringir acceso mediante ACL de gestión o VRF OOB.
- Confundir el modelo de datos (**YANG**) con el transporte (**NETCONF/RESTCONF/gRPC**) o la codificación (**XML/JSON/GPB**).

## Checklist antes de avanzar

- [ ] Diferenciar `container`, `list`, `leaf`, `config true` y `config false` en un esquema YANG.
- [ ] Comparar **NETCONF** (`830`, XML, `candidate`) frente a **RESTCONF** (`443`, JSON/XML).
- [ ] Justificar por qué **Streaming Telemetry Push** (`on-change` / `periodic`) supera a SNMP Polling.
- [ ] Consultar interfaces en formato JSON mediante `curl` sobre `/restconf/data/`.
