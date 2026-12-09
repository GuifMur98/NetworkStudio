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

Un NOC profesional no solo mueve paquetes: **mide, alerta y registra con integridad criptográfica**. Depender de **SNMPv2c** con cadenas `public`/`private` expone la configuración y topología en texto claro, mientras que ejecutar **NTP** sin autenticación permite que un atacante manipule la hora del sistema para falsificar registros de auditoría o invalidar certificados TLS/PKI. Integrar **SNMPv3 AuthPriv**, **NTP autenticado**, **Syslog estructurado** y **Flexible NetFlow** proporciona observabilidad completa y trazabilidad forense fiable.

## 1. SNMPv3 AuthPriv frente a Versiones Anteriores

La arquitectura **SNMP (Simple Network Management Protocol)** se compone de un **NMS / Manager** que consulta al **Agente** del dispositivo (puerto **UDP 161**) mediante operaciones `Get`, `GetNext`, `GetBulk` y `Set`, mientras el agente envía alertas asíncronas (`Trap` sin confirmación o `Inform` con ACK) hacia el puerto **UDP 162** del servidor. Cada variable monitoreada (uso de CPU, estado de interfaz, octetos) se identifica en una base **MIB** mediante un **OID (Object Identifier)**.

| Versión | Mecanismo | Integridad / Cifrado | Recomendación |
| :--- | :--- | :--- | :--- |
| SNMPv1 / v2c | Community String | Texto plano (ninguno) | Evitar en producción |
| SNMPv3 `noAuthNoPriv` | Usuario USM | Sin hash ni cifrado | Solo pruebas aisladas |
| SNMPv3 `authNoPriv` | HMAC-MD5 / SHA | Autenticación sin cifrado | Aceptable en red OOB |
| SNMPv3 `authPriv` | SHA + AES-128 | **Completa (hash + payload cifrado)** | **Estándar recomendado** |

```cisco
! Restringir qué servidor NMS puede consultar por SNMPv3
R1(config)# ip access-list standard ACL_NMS_ONLY
R1(config-std-nacl)# permit 10.10.99.5
R1(config-std-nacl)# exit

! Crear grupo con modelo de seguridad v3 priv (USM) y asociar usuario SHA + AES
R1(config)# snmp-server group NOC_GROUP v3 priv access ACL_NMS_ONLY
R1(config)# snmp-server user NOC_ADMIN NOC_GROUP v3 auth sha AuthPass2026 priv aes 128 PrivPass2026
R1(config)# snmp-server location DataCenter-Rack-A1
R1(config)# snmp-server contact noc@empresa.local
R1(config)# snmp-server host 10.10.99.5 version 3 priv NOC_ADMIN
```

## 2. NTP Autenticado y Marcas de Tiempo Syslog

**NTP (Network Time Protocol, UDP 123)** sincroniza relojes mediante una jerarquía de niveles llamada **Stratum** (`0` para relojes atómicos/GPS de referencia, `1` para servidores conectados directamente a ellos, hasta `15` saltos válidos; `Stratum 16` significa reloj no sincronizado). Al activar `ntp authenticate`, el router solo acepta la hora si el servidor conoce la clave simétrica confiable (`trusted-key`).

```cisco
R1(config)# ntp authenticate
R1(config)# ntp authentication-key 10 md5 NtpSecreta2026
R1(config)# ntp trusted-key 10
R1(config)# ntp server 10.10.99.5 key 10
R1(config)# ntp source Loopback0

! Syslog con fecha real, milisegundos, zona horaria y nivel informational (6)
R1(config)# service timestamps log datetime msec localtime show-timezone
R1(config)# logging source-interface Loopback0
R1(config)# logging host 10.10.99.5
R1(config)# logging trap informational
R1(config)# logging buffered 32768
```

Recuerda que **Syslog (UDP 514)** clasifica los eventos en 8 niveles de severidad del `0` (**Emergency**) al `7` (**Debugging**). Configurar `logging trap informational` (`6`) envía todos los niveles del `0` al `6`, excluyendo únicamente los mensajes de depuración (`7`) que saturarían el servidor central.

## 3. Telemetría de Flujos con Flexible NetFlow

Mientras una captura **PCAP / SPAN** guarda cada byte del paquete incluyendo el payload de aplicación (consumiendo gran almacenamiento y CPU), **NetFlow** contabiliza metadatos estadísticos de cada flujo unidireccional identificado por la tupla de 7 campos: IP origen, IP destino, puerto origen, puerto destino, protocolo L3, campo ToS/DSCP e interfaz de entrada.

```cisco
R1(config)# flow exporter EXPORTER_NOC
R1(config-flow-exporter)# destination 10.10.99.5
R1(config-flow-exporter)# source Loopback0
R1(config-flow-exporter)# transport udp 2055
R1(config-flow-exporter)# exit

R1(config)# flow monitor MONITOR_WAN
R1(config-flow-monitor)# record netflow ipv4 original-input
R1(config-flow-monitor)# exporter EXPORTER_NOC
R1(config-flow-monitor)# exit

R1(config)# interface GigabitEthernet0/0
R1(config-if)# ip flow monitor MONITOR_WAN input
```

## 4. Verificación de Telemetría y Reloj

```cisco
! Asterisco (*) indica el servidor NTP sincronizado activo
R1# show ntp associations
R1# show ntp status

! Auditar usuarios USM, grupos VACM y caché activa de flujos NetFlow
R1# show snmp user
R1# show snmp group
R1# show flow monitor MONITOR_WAN cache
```

## Errores comunes

- **Configurar `ntp server` olvidando `ntp trusted-key <ID>`**: Aunque la clave exista, el cliente no confiará en ella y permanecerá en estado no sincronizado (`Stratum 16`).
- **Omitir `priv` en `snmp-server group NOC_GROUP v3 priv`**: El grupo queda en `noAuthNoPriv` o `authNoPriv` y rechaza o degrada el cifrado AES del usuario.
- **Dejar Syslog con `uptime` en lugar de `datetime msec`**: Impide correlacionar cronológicamente un incidente entre routers, switches y firewalls en un SIEM.
- **Olvidar `source-interface Loopback0` en NTP/Syslog/NetFlow**: Hace que el router envíe registros con distintas IPs de salida según cambie el enrutamiento, fragmentando la identidad del equipo en el NOC.

## Checklist antes de avanzar

- [ ] Verifico asociación NTP sincronizada (`*`) y `Stratum` válido con `show ntp associations` y `show ntp status`.
- [ ] Audito grupo/usuario SNMPv3 (`auth` + `priv`) con `show snmp user` y `show snmp group`.
- [ ] Configuro `service timestamps log datetime msec` y comprendo la escala de severidad Syslog `0–7`.
- [ ] Diferencio una captura PCAP completa frente a estadísticas de flujo NetFlow por UDP `2055`.
