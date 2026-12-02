---
title: "Telemetría Segura: SNMPv3 AuthPriv, NTP Autenticado y NetFlow"
order: 7
duration: 45
objectives:
  - "Implementar SNMPv3 en modo AuthPriv (SHA + AES) evitando comunidades en texto claro de SNMPv1/v2c."
  - "Configurar sincronización horaria NTP autenticada con llave MD5 para trazabilidad forense."
  - "Comprender cómo Flexible NetFlow recopila flujos de tráfico (IP, puertos, bytes, QoS) hacia un colector NOC."
examTopics: ["4.4", "4.5", "4.6"]
lab: "lab-43-snmpv3-syslog-ntp-auth"
quiz:
  - q: "¿Qué nivel de seguridad SNMPv3 cifra tanto la autenticación (hash) como los datos SNMP?"
    options:
      - "authPriv (Authentication + Privacy)"
      - "authNoPriv"
      - "noAuthNoPriv"
      - "community read-write"
    answer: 0
    explain: "authPriv autentica al usuario (SHA/SHA-2) y cifra el payload SNMP (AES-128), protegiendo configuraciones y OIDs."
  - q: "¿Por qué es crítico sincronizar relojes mediante NTP autenticado antes de enviar Syslog?"
    options:
      - "Permite correlacionar cronológicamente incidentes de seguridad y cambios en logs y certificados TLS/PKI entre múltiples equipos"
      - "Aumenta el ancho de banda de los enlaces troncales"
      - "Evita asignar IP a interfaces Loopback"
      - "Reemplaza la tabla MAC del switch"
    answer: 0
    explain: "Sin relojes sincronizados resulta imposible reconstruir incidentes entre firewalls y routers y se previenen ataques de tiempo falso en NTP."
  - q: "¿Qué tupla básica define un flujo en NetFlow clásico o Flexible NetFlow?"
    options:
      - "IP origen, IP destino, puerto origen, puerto destino, protocolo L3, clase ToS/DSCP e interfaz lógica de entrada"
      - "Únicamente la dirección MAC origen"
      - "Solo el número de VLAN nativa"
      - "El identificador AS de BGP"
    answer: 0
    explain: "Un flow identifica una conversación unidireccional y contabiliza paquetes, bytes y duración sin almacenar el payload como PCAP."
  - q: "¿Qué comando habilita marcas de tiempo precisas con año y zona horaria en mensajes Syslog de Cisco IOS?"
    options:
      - "service timestamps log datetime msec localtime show-timezone"
      - "logging buffered 16384"
      - "snmp-server enable traps"
      - "clock summer-time"
    answer: 0
    explain: "'service timestamps log datetime msec' antepone fecha y hora reales en lugar de uptime desde reinicio."
---
## Para qué sirve este tema

Un NOC profesional no solo mueve paquetes: **mide, alerta y registra con integridad criptográfica**. SNMPv2c con cadenas `public`/`private` expone la topología en claro y NTP sin autenticación permite adulterar líneas de tiempo en auditorías.

## 1. SNMPv3 AuthPriv vs Versiones Anteriores

| Versión | Mecanismo | Confidencialidad | Recomendación |
| :--- | :--- | :--- | :--- |
| SNMPv1 / v2c | Community String | Texto plano | Evitar en producción |
| SNMPv3 `noAuthNoPriv` | Usuario | Ninguna | Solo pruebas cerradas |
| SNMPv3 `authNoPriv` | HMAC-MD5/SHA | Solo auth (sin cifrado) | Aceptable en red OOB |
| SNMPv3 `authPriv` | SHA + AES-128 | **Completa (payload cifrado)** | **Estándar recomendado** |

```cisco
R1(config)# snmp-server group NOC_GROUP v3 priv
R1(config)# snmp-server user NOC_ADMIN NOC_GROUP v3 auth sha AuthPass2026 priv aes 128 PrivPass2026
R1(config)# snmp-server location DataCenter-Rack-A1
R1(config)# snmp-server contact noc@empresa.local
```

## 2. NTP Autenticado y Marcas de Tiempo Syslog

```cisco
R1(config)# ntp authenticate
R1(config)# ntp authentication-key 10 md5 NtpSecreta2026
R1(config)# ntp trusted-key 10
R1(config)# ntp server 10.10.99.5 key 10
R1(config)# service timestamps log datetime msec localtime show-timezone
R1(config)# logging host 10.10.99.5
R1(config)# logging trap informational
```

## 3. Monitoreo Ligero con NetFlow

Mientras Wireshark/PCAP captura cada byte del paquete, **NetFlow** exporta metadatos estadísticos UDP hacia un colector (ej. UDP `2055`), revelando qué host consume el enlace WAN, qué puertos usa o si la marcación DSCP funciona.

## Errores comunes

- Configurar `ntp server` olvidando `ntp trusted-key <ID>`.
- Omitir `priv` en `snmp-server group NOC_GROUP v3 priv`.
- Dejar Syslog con `uptime` en lugar de `datetime msec`.

## Checklist antes de avanzar

- [ ] Verificar asociación NTP sincronizada (`*`) con `show ntp associations` y `show ntp status`.
- [ ] Auditar grupo/usuario SNMPv3 con `show snmp user` y `show snmp group`.
- [ ] Diferenciar PCAP completo frente a estadísticas de flujo NetFlow.
