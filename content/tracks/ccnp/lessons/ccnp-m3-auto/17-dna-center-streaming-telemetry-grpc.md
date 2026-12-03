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
## Programabilidad Real en Cisco IOS XE (`C8000v` / `CSR1000v`)

En **CCNP ENCOR 350-401**, las APIs se aplican directamente sobre routers Cisco IOS XE reales habilitando los daemons `netconf-yang` y `restconf`:

```cisco
! Habilitar RESTCONF y NETCONF en Cisco C8000v / CSR1000v
C8K-1(config)# ip http secure-server
C8K-1(config)# ip http authentication local
C8K-1(config)# restconf
C8K-1(config)# netconf-yang

! Suscripción Streaming Telemetry (gRPC Dial-Out)
C8K-1(config)# telemetry ietf subscription 101
C8K-1(config-mdt-subs)# encoding encode-kvgpb
C8K-1(config-mdt-subs)# stream yang-push
C8K-1(config-mdt-subs)# update-policy periodic 500
C8K-1(config-mdt-subs)# receiver ip address 10.90.0.10 57500 protocol grpc-tcp
```

Desde Linux con `curl`, la URL `https://10.90.0.1/restconf/data/ietf-interfaces:interfaces` devuelve el árbol YANG completo en JSON.
