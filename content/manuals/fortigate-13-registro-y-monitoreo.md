---
title: "FortiGate 13 · Registro, Monitoreo, Syslog, SNMP y FortiAnalyzer"
order: 22
category: "Fortinet FortiGate"
description: "Arquitectura de observabilidad en FortiOS: niveles de severidad de logs, almacenamiento en memoria/disco, envío a FortiAnalyzer y servidores Syslog/SNMPv3."
readTimeMinutes: 45
---

# Manual Técnico: Registro, Observabilidad, Syslog, SNMPv3 y FortiAnalyzer

Un firewall de próxima generación sin observabilidad estructurada opera a ciegas. En entornos empresariales y regulados (PCI-DSS, ISO 27001, HIPAA, ENS), la retención inmutable de registros, la correlación temprana de amenazas y la telemetría continua de CPU, memoria y sesiones resultan críticas tanto para la detección de intrusiones como para la resolución de incidentes y el análisis forense posterior. Sin embargo, registrar todo sin criterio técnico puede saturar la CPU del equipo, desgastar los ciclos de escritura del almacenamiento flash o colapsar enlaces WAN de baja capacidad.

Este manual detalla la arquitectura completa de observabilidad de **FortiOS 7.x**: cómo clasifica y procesa el demonio **`miglogd`** los distintos tipos de eventos, cómo diseñar el pipeline hacia **FortiAnalyzer** mediante el protocolo **OFTP**, cómo integrar **Syslog** hacia plataformas SIEM externas, cómo asegurar la telemetría proactiva mediante **SNMPv3 AuthPriv** y cómo automatizar respuestas operativas ante incidentes con **Automation Stitches**.

---

## 1. Pipeline de Observabilidad y Taxonomía de Logs en FortiOS

![Pipeline de observabilidad: FortiAnalyzer OFTP, Syslog, SNMPv3 y Automation Stitches](/illustrations/manuals/fortigate-13-registro-y-monitoreo.svg)

Cuando una sesión o evento de seguridad genera un registro en el kernel o en los demonios de inspección (`ipsengine`, `wad`, `iked`), el paquete de telemetría no se escribe directamente en disco ni se envía de forma bloqueante por la red. En su lugar, pasa al demonio central **`miglogd`** (*Migration/Log Daemon*), que gestiona colas en memoria, aplica filtros de severidad por destino, comprime los registros y los despacha de manera asíncrona hacia los repositorios configurados: disco local/memoria, **FortiAnalyzer**, **FortiGate Cloud** y uno o más servidores **Syslog** remotos.

### Categorías Oficiales de Logs en FortiOS

| Categoría Principal | Subtipos Clave | Información Registrada | Cuándo se Genera |
| :--- | :--- | :--- | :--- |
| **Traffic Logs** | `forward`, `local`, `sniffer`, `ztna` | IP/puerto origen-destino, traducción NAT, bytes enviados/recibidos, duración, `policyid`, aplicación L7 y acción (`accept`/`deny`) | Según `set logtraffic all \| utm \| disable` en cada política de firewall o en `implicit-deny` |
| **Security Logs** | `virus`, `ips`, `webfilter`, `app-ctrl`, `dlp`, `ssl`, `waf`, `ssh` | Firmas detectadas, URLs bloqueadas, archivos maliciosos en cuarentena, acción ejecutada (`blocked`/`passthrough`) y nivel de amenaza | Cada vez que un perfil de seguridad UTM inspecciona y coincide con una firma o regla |
| **Event Logs** | `system`, `vpn`, `user`, `router`, `ha`, `sdwan`, `security-rating` | Cambios de configuración por administrador, failover FGCP, caídas de SLA SD-WAN, levantamiento/caída IPsec, adyacencias BGP/OSPF y eventos de sistema | En tiempo real ante cualquier cambio de estado en el plano de control o salud del dispositivo |

### Escala Oficial de Severidad (RFC 5424) y Dimensionamiento

FortiOS adopta los ocho niveles estándar del protocolo Syslog:

| Nivel Numérico | Nombre Oficial | Significado Técnico | Política de Retención / Envío Recomendada |
| :---: | :--- | :--- | :--- |
| **`0`** | `emergency` | Sistema inutilizable o fallo crítico de arranque | Alertar de inmediato vía SNMP Trap + Automation Stitch + Syslog |
| **`1`** | `alert` | Se requiere acción inmediata (ej. ataque crítico o Conserve Mode extremo) | Alertar y registrar en todos los destinos |
| **`2`** | `critical` | Condiciones críticas de hardware, licencia o failover HA | Registrar siempre en FortiAnalyzer y SIEM |
| **`3`** | `error` | Errores de demonios, fallos de negociación IKE o errores de interfaz | Registrar siempre para troubleshooting proactivo |
| **`4`** | `warning` | Advertencias operativas, SLA degradado o intentos de acceso fallidos | Registrar siempre en producción |
| **`5`** | `notice` | Eventos normales pero significativos (cambios de política, login admin) | Nivel mínimo recomendado para auditoría de cumplimiento |
| **`6`** | `information` | Telemetría normal de sesiones aceptadas/cerradas y tráfico | Estándar recomendado hacia **FortiAnalyzer** (`logtraffic all` en políticas clave) |
| **`7`** | `debug` | Trazas detalladas internas de depuración | **Nunca habilitar de forma permanente en producción**; solo temporalmente en diagnóstico |

---

## 2. Almacenamiento Local vs FortiAnalyzer vs Syslog / SIEM

Elegir dónde y cómo almacenar los logs define tanto la vida útil del hardware como la capacidad forense de la organización:

| Destino de Registro | Protocolo y Puerto | Persistencia y Escalabilidad | Ventajas y Consideraciones de Diseño |
| :--- | :--- | :--- | :--- |
| **Memoria RAM (`memory`)** | Interno | Volátil (se pierde al reiniciar); buffer circular de pocos MB | Disponible en modelos sin SSD (`40F`, `60F`). Solo sirve para diagnóstico inmediato, nunca para cumplimiento normativo |
| **Disco Interno (`disk`)** | Interno SSD / Flash | Local (ej. 32 GB–480 GB en modelos `101F`, `201F`) | Alimenta gráficos de **FortiView** y sirve como caché local (*store-and-upload*) si se corta el enlace hacia FortiAnalyzer. Vigilar desgaste SSD (*logdisk-usage*) |
| **FortiAnalyzer (`fortianalyzer`)** | **OFTP** sobre **TCP/514** con cifrado TLS y compresión **LZ4** | Centralizada (TB/PB en appliance, VM o Cloud) | Correlaciona múltiples FortiGates, detecta *Indicators of Compromise (IoC)*, genera reportes ejecutivos y retiene logs sin sobrecargar la CPU del firewall |
| **Syslog Remoto (`syslogd`)** | UDP/514, **TCP/6514 (TLS)** o TCP confiable | Centralizada en SIEM terceros (Wazuh, Splunk, QRadar, Elastic) | Soporta formatos `default` (key-value), `csv`, `cef` (ArcSight) y `rfc5424`. En producción sobre WAN/Cloud exige **TCP + TLS (`enc-algorithm high`)** |

### Cómo Funciona OFTP y el Búfer *Store-and-Upload*

Cuando FortiGate envía logs a **FortiAnalyzer**, utiliza el protocolo propietario **OFTP (*Optimized Fortinet Telemetry Protocol*)** sobre el puerto **TCP/514** encapsulado en TLS. Con `set upload-option realtime` y `set reliable enable`, FortiAnalyzer confirma la recepción de cada lote comprimido. Si la comunicación con FortiAnalyzer se interrumpe (por caída WAN o mantenimiento del colector), FortiGate almacena automáticamente los registros pendientes en una cola dedicada en su disco duro interno (`store-and-upload`) hasta llenar la cuota asignada. Al restablecerse el túnel OFTP, el demonio `fgtlogd` / `miglogd` vacía progresivamente la cola histórica sin perder evidencia forense.

---

## 3. Configuración Completa en CLI: FortiAnalyzer, Syslog TLS, SNMPv3 y Automation Stitches

El siguiente bloque configura un esquema completo de observabilidad empresarial endurecido: almacenamiento local controlado en SSD, conexión cifrada y confiable con FortiAnalyzer, exportación secundaria en formato CEF sobre TLS hacia un SIEM corporativo, agente **SNMPv3 AuthPriv** (SHA-256 + AES) y un **Automation Stitch** que envía alerta inmediata ante caída de nodo HA o entrada en *Conserve Mode*.

```fortigate
# =========================================================================
# 1. ALMACENAMIENTO LOCAL EN DISCO Y POLÍTICA DE REGISTRO GLOBAL
# =========================================================================
config log disk setting
    set status enable
    set ips-archive enable
    set max-log-file-size 100
    set maximum-log-age 14
    set full-final-warning-threshold 80
end

config log setting
    set resolve-ip disable
    set log-user-in-upper enable
    set fwpolicy-implicit-log enable
    set local-in-allow enable
    set local-in-deny-unicast enable
    set local-in-deny-broadcast disable
end

# =========================================================================
# 2. FORTIANALYZER (OFTP SOBRE TCP/514 CON TLS Y CONFIABILIDAD)
# =========================================================================
config log fortianalyzer setting
    set status enable
    set server "10.10.5.60"
    set source-ip "10.10.1.1"
    set upload-option realtime
    set reliable enable
    set enc-algorithm high
    set ssl-min-proto-version TLSv1-2
    set certificate-verification enable
end

config log fortianalyzer filter
    set severity information
    set forward-traffic enable
    set local-traffic enable
    set sniffer-traffic enable
    set anomaly enable
    set voip enable
end

# =========================================================================
# 3. SYSLOG REMOTO CIFRADO (TLS TCP/6514 HACIA SIEM EXTERNO)
# =========================================================================
config log syslogd setting
    set status enable
    set server "10.10.5.50"
    set mode reliable
    set port 6514
    set enc-algorithm high
    set facility local7
    set format cef
    set source-ip "10.10.1.1"
end

config log syslogd filter
    set severity warning
end

# =========================================================================
# 4. SNMPv3 AUTHPRIV (SHA-256 + AES-128) Y HABILITACIÓN EN INTERFAZ
# =========================================================================
config system snmp sysinfo
    set status enable
    set description "FortiGate Perimetral HQ - Cluster A-P"
    set location "Datacenter Principal - Rack B04"
    set contact-info "noc-seguridad@empresa.local"
end

config system snmp user
    edit "noc_snmpv3_ro"
        set security-level auth-priv
        set auth-proto sha256
        set auth-pwd "AuthKeyFuerte#2026!"
        set priv-proto aes
        set priv-pwd "PrivKeyFuerte#2026!"
        set queries enable
        set trap-status enable
        set trap-lport 162
        set trap-rport 162
        set notify-hosts 10.10.5.55
        set events cpu-high mem-low log-full intf-ip vpn-tun-up vpn-tun-down ha-switch
    next
end

# ¡IMPRESCINDIBLE! Permitir consultas SNMP únicamente en la interfaz de gestión interna
config system interface
    edit "mgmt"
        append allowaccess snmp
    next
end

# =========================================================================
# 5. AUTOMATION STITCH: ALERTA INMEDIATA POR WEBHOOK / CORREO ANTE CONSERVE MODE
# =========================================================================
config system automation-trigger
    edit "TRIG_CONSERVE_MODE"
        set event-type low-memory
    next
end

config system automation-action
    edit "ACT_WEBHOOK_NOC"
        set action-type webhook
        set uri "https://noc.empresa.local/api/v1/alerts/fortigate"
        set http-body "{\"device\":\"%%devname%%\",\"event\":\"Conserve Mode Activated\",\"time\":\"%%log.time%%\"}"
        set port 443
    next
end

config system automation-stitch
    edit "STITCH_ALERTA_MEMORIA"
        set trigger "TRIG_CONSERVE_MODE"
        config actions
            edit 1
                set action "ACT_WEBHOOK_NOC"
                set required enable
            next
        end
    next
end
```

> **Impacto del `resolve-ip`:** Mantener `set resolve-ip disable` en `config log setting` es fundamental para el rendimiento. Si lo activas, FortiGate intentará resolver consultas DNS inversas (`PTR`) en tiempo real por cada dirección IP que aparezca en FortiView, consumiendo CPU y generando cientos de consultas DNS innecesarias. La resolución de nombres debe delegarse a la consola de FortiAnalyzer o al navegador del operador.

---

## 4. Verificación Operativa, Filtrado CLI y Diagnóstico de Colas

Incluso sin interfaz gráfica o cuando el entorno está aislado, el administrador puede consultar logs filtrados directamente en consola SSH y auditar el estado exacto de conexión hacia FortiAnalyzer y Syslog:

```fortigate
# 1. Consultar logs locales filtrados desde CLI (category 0=traffic, 1=event, 2=utm)
execute log filter device 0
execute log filter category 0
execute log filter field srcip 10.20.10.45
execute log filter field dstport 443
execute log filter view-lines 15
execute log display

# Salida esperada de execute log display:
# 1: date=2026-12-08 time=10:14:22 logid="0000000013" type="traffic" subtype="forward" level="notice"
#    vd="root" srcip=10.20.10.45 srcport=54321 srcintf="port3" dstip=52.114.128.10 dstport=443 dstintf="port1"
#    sessionid=884120 proto=6 action="close" policyid=10 service="HTTPS" app="Microsoft.Teams" sentbyte=14520 rcvdbyte=89210

# 2. Comprobar conectividad OFTP, autorización de serial y cuota en FortiAnalyzer
FGT-HQ # diagnose log fortianalyzer test-connectivity
FortiAnalyzer Host Name: FAZ-CORP-01
FortiGate Device ID: FG100FTK21001234
Registration: registered
Connection: allow
Disk Space (Used/Allocated): 18420MB/512000MB
Analytics Usage (Used/Allocated): 14200MB/512000MB
Log file/day (Last 7 days): 1.8GB/day

# 3. Inspeccionar colas en memoria, descartes y tasa de eventos del demonio miglogd
FGT-HQ # diagnose test application miglogd 6
log_rate=1240/s, max_log_rate=4820/s
disk_queue=0, faz_queue=0, syslog_queue=0
dropped_logs_due_to_queue_full=0

# 4. Probar conectividad y envío real hacia FortiAnalyzer / Syslog
FGT-HQ # diagnose log test
generating a system event message with level - warning - failed to connect...
```

Observa la salida de **`diagnose test application miglogd 6`**: si `faz_queue` o `syslog_queue` crecen de manera sostenida y `dropped_logs_due_to_queue_full` supera cero, significa que la tasa de generación de logs (`log_rate`) excede la capacidad de ancho de banda hacia el colector o que el servidor receptor está caído/rechazando conexiones.

---

## 5. Escenario Práctico Resuelto: Desaparición de Logs de Seguridad y Sondeo SNMP Fallido

**Contexto:** El equipo SOC reporta que desde hace 48 horas no llegan registros del nuevo FortiGate sucursal al SIEM corporativo ni aparecen gráficas de CPU en el servidor de monitoreo Zabbix, aunque el acceso HTTPS de administración al firewall funciona con normalidad.

**Paso 1 — Diagnóstico de logging:** Al ejecutar `diagnose log fortianalyzer test-connectivity`, aparece `Registration: un-registered` o `Connection: denied`. Paralelamente, `diagnose test application miglogd 6` revela `syslog_queue=4096` y `dropped_logs_due_to_queue_full=128450`.

**Paso 2 — Análisis de causas raíz:**
- Para FortiAnalyzer: el firewall fue reemplazado por RMA y cambió su número de serie (`FG100F...`), por lo que en **FortiAnalyzer → Device Manager** figuraba en estado *Unauthorized*.
- Para Syslog: la política `config log syslogd setting` tenía `set mode reliable` (TCP/6514), pero una política de firewall en el túnel hacia el Datacenter solo permitía `UDP/514` y no existía `set source-ip` definido, haciendo que el firewall originara las tramas con la IP de la interfaz de salida en lugar de la IP LAN de gestión autorizada en el SIEM.
- Para SNMPv3: el servidor Zabbix tenía configuradas las credenciales correctas, pero al ejecutar `show system interface port3` faltaba `snmp` en `set allowaccess` y `trustedhost` o `notify-hosts` tenía una máscara incorrecta.

**Paso 3 — Plan de remediación:**
1. Autorizar el nuevo número de serie dentro de FortiAnalyzer (o mediante `execute log fortianalyzer-cloud` según arquitectura) y confirmar `Connection: allow`.
2. Configurar explícitamente `set source-ip 10.20.1.1` en `config log syslogd setting` y `config log fortianalyzer setting`, y verificar conectividad TCP/6514 con `execute telnet-options` / `diagnose sniffer packet any 'host 10.10.5.50 and port 6514' 4 10 l`.
3. Añadir `append allowaccess snmp` en la interfaz por donde consulta Zabbix y validar el flujo con `diagnose debug application snmpd -1` temporalmente hasta ver las peticiones `GetBulkRequest` exitosas.

---

## Errores Comunes y Troubleshooting en Producción

1. **No se registran sesiones bloqueadas ni tráfico permitido en FortiView:** Verifica que cada política de firewall tenga `set logtraffic all` (o `utm`), y confirma que `set fwpolicy-implicit-log enable` esté activo en `config log setting` para capturar los descartes de la política implícita final (`Implicit Deny`).
2. **El almacenamiento local SSD llega al 95 % y sobreescribe logs recientes en pocas horas:** Al habilitar `set logtraffic all` en políticas de altísimo volumen (ej. tráfico DNS o escaneos internos) sin excluir tráfico benigno o sin FortiAnalyzer externo, la rotación local elimina los logs rápidamente. Ajusta `maximum-log-age` y traslada el histórico a FortiAnalyzer.
3. **Consultas SNMPv3 devuelven `Authentication failure` o *Timeout*:** El algoritmo `auth-proto` (`sha256` vs `sha1`) o `priv-proto` (`aes` vs `des`) entre FortiGate y Zabbix/PRTG no coincide exactamente, o se omitió `snmp` dentro de `allowaccess` de la interfaz receptora. Además, si hay un clúster HA activo y consultas por la IP fija de `ha-mgmt-interfaces`, recuerda que el `engineID` SNMP puede variar si no consultas la IP virtual del clúster o si no configuras el polling por cada nodo individualmente.
4. **Logs locales del propio firewall (`local-in`) inundan el SIEM:** Activar `local-in-deny-unicast enable` en interfaces WAN expuestas a Internet genera miles de logs por minuto provenientes de escaneos automáticos de bots en TCP/22, 443, 3389. En interfaces WAN públicas, evalúa filtrar estos registros en el SIEM o limitar el nivel de severidad exportado por Syslog.
5. **Certificado expirado bloquea envío a FortiAnalyzer (`enc-algorithm high`):** Cuando `certificate-verification enable` está activo y cambia el certificado de FortiAnalyzer sin importar su CA en FortiGate, el canal TLS OFTP falla silenciosamente. Verifica errores SSL con `diagnose debug application fgtlogd -1` (o `forticldd`).

---

## Checklist de Dominio y Verificación Rápida

- [ ] `config log setting` tiene `fwpolicy-implicit-log enable` y `resolve-ip disable` (protección de CPU).
- [ ] FortiAnalyzer conectado vía OFTP (`TCP/514`) con `enc-algorithm high`, `reliable enable` y `Registration: registered` / `Connection: allow` confirmado.
- [ ] Si existe SIEM externo por Syslog, utiliza modo confiable cifrado (`TCP/6514` o sobre túnel IPsec) y `source-ip` explícito alineado con las reglas de firewall del colector.
- [ ] SNMPv3 configurado exclusivamente en nivel **`auth-priv`** (`sha256` + `aes`), `allowaccess snmp` habilitado únicamente en la interfaz interna de gestión y `notify-hosts` restringido a los servidores NMS autorizados.
- [ ] Al menos un **Automation Stitch** configurado para notificar eventos críticos (`low-memory` / Conserve Mode, `ha-switch`, cambios de configuración).
- [ ] Verificado `diagnose test application miglogd 6` con `dropped_logs_due_to_queue_full=0`.
