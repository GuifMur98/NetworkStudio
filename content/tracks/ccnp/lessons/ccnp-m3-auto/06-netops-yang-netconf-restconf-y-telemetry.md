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

En CCNP ENCOR (`350-401`), la automatización pasa de ser conceptual a operativa: debes entender cómo **YANG** describe la estructura de configuración/estado, cómo **NETCONF/RESTCONF** la manipulan transaccionalmente y por qué **Model-Driven Telemetry** reemplaza a SNMP polling.

## 1. Anatomía de YANG (`container`, `list`, `leaf`)

- **Contenedor (`container`):** agrupa subárboles (ej. `interfaces`).
- **Lista (`list`):** tabla indexada por clave (`key "name"`).
- **Hoja (`leaf`):** valor escalar con tipo estricto (`string`, `uint32`, `inet:ipv4-address`).
- **`config true` vs `config false`:** separa configuración escribible de contadores/estado operativo.

## 2. Operaciones NETCONF (SSH Puerto `830`)

| RPC NETCONF | Función |
| :--- | :--- |
| `<get-config>` | Lee configuración (`running` / `candidate`) |
| `<get>` | Lee configuración + estado operativo combinado |
| `<edit-config>` | Aplica cambios XML validados contra esquema YANG |
| `<lock>` / `<commit/>` | Bloquea datastore y confirma cambios atómicamente |

## 3. SNMP Polling (Pull) vs Streaming Telemetry (Push)

Mientras SNMP interroga OID por OID cada 5 minutos consumiendo CPU del plano de control en árboles MIB planos, **gRPC / gNMI Streaming Telemetry** mantiene un canal continuo donde el router envía deltas o snapshots YANG cada 5–10 segundos directo a colectores como Telegraf/Prometheus.

## Errores comunes

- Intentar escribir vía RESTCONF `PATCH` sobre una hoja marcada en YANG como `config false`.
- Abrir acceso NETCONF (`netconf-yang`) sin restringirlo mediante ACL de gestión VRF/OOB.

## Checklist antes de avanzar

- [ ] Diferenciar modelo de datos (YANG), codificación (XML/JSON/Protobuf) y transporte (SSH 830 / HTTPS 443 / gRPC).
- [ ] Explicar `config true` vs `config false` y datastore `candidate`.
- [ ] Comparar SNMP polling frente a dial-out Streaming Telemetry.
