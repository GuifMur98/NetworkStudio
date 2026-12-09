---
title: "FortiGate 19 · FortiAnalyzer NSE 5: OFTP SIEM Logs, ADOM Analytics, IOCs y Playbooks"
order: 35
category: "Fortinet FortiGate"
description: "Plataforma SIEM y analítica de seguridad con FortiAnalyzer (NSE 5): modos Analyzer/Collector, protocolo OFTP (TCP 514), cuotas de almacenamiento Archive/Analytics, SQL Datasets, IOCs, Event Handlers y Playbooks SOAR."
readTimeMinutes: 50
---

# Manual Técnico: FortiAnalyzer (NSE 5) — OFTP SIEM Logs, ADOM Analytics, IOCs y Playbooks

En una arquitectura de ciberseguridad moderna, la visibilidad en tiempo real y la capacidad de correlación forense determinan el tiempo medio de detección (**MTTD**) y respuesta (**MTTR**) ante una intrusión. Un FortiGate operando de forma aislada dispone de recursos de memoria y disco limitados para almacenar registros históricos; además, analizar eventos en docenas de firewalls de forma independiente impide detectar movimientos laterales coordinados, campañas de *phishing* o comunicaciones hacia infraestructura de Comando y Control (C2). **FortiAnalyzer (FAZ)** resuelve esta brecha centralizando la recolección, normalización, indexación SQL, detección de amenazas (**IOC / SOC SIEM**) y automatización de respuesta (**Playbooks SOAR**), conformando el segundo pilar esencial de la certificación **NSE 5 / FCP Security Operations**.

Más allá de recibir Syslog pasivo, FortiAnalyzer emplea el protocolo binario propietario **OFTP (*Optimized Fabric Telemetry Protocol*)** sobre TLS en el puerto **TCP 514**, mantiene una arquitectura dual de almacenamiento (**Archive** comprimido vs. **Analytics** indexado en base de datos PostgreSQL), ejecuta motores de correlación continua mediante *Event Handlers* y puede orquestar acciones automáticas de cuarentena de hosts comprometidos directamente contra FortiGate o FortiManager.

---

## 1. Arquitectura de FortiAnalyzer: Modos Operativos y Flujo de Ingesta OFTP

![Arquitectura FortiAnalyzer (NSE 5): OFTP Logs, ADOM Analytics, IOCs y Playbooks](/illustrations/manuals/fortigate-19-fortianalyzer-siem-logs-y-playbooks.svg)

El procesamiento interno de registros en FortiAnalyzer sigue un pipeline altamente optimizado diseñado para soportar desde cientos hasta cientos de miles de logs por segundo (*Logs/sec*):

1. **Transporte OFTP (TCP 514) y Reliable Logging:** Los equipos FortiGate (`miglogd` / `logd`) envían logs hacia FortiAnalyzer utilizando OFTP sobre TLS (`enc-algorithm high`). A diferencia del Syslog UDP tradicional (sin confirmación de entrega ni cifrado), OFTP comprime lotes en LZ4/zlib y, cuando se habilita `reliable enable`, utiliza TCP con acuse de recibo transaccional: si el enlace WAN cae, el FortiGate almacena en caché local (memoria o SSD interno) los logs pendientes y los reenvía en orden cuando la sesión OFTP se restablece.
2. **Modos Operativos (`Analyzer` vs. `Collector`):**
   - **Analyzer Mode (Por defecto):** Ejecuta el ciclo completo: recibe logs por `oftpd`, escribe archivos comprimidos en bruto (*Archive*), inserta registros en la base de datos SQL (*Analytics*), evalúa *Event Handlers*, corre análisis de *Indicators of Compromise (IOC)*, genera reportes y ejecuta Playbooks.
   - **Collector Mode:** Deshabilita la indexación SQL, reportes y alertas locales para dedicar el 100% de CPU/IOPS a recolectar altos volúmenes de logs en sedes remotas o redes DMZ y reenviarlos comprimidos por lotes (*Log Forwarding*) hacia un FortiAnalyzer central en modo Analyzer, optimizando latencia y ancho de banda WAN.
3. **Motor `sqlplugind` y Almacenamiento Dual (Archive vs. Analytics):**
   - **Archive Logs (Logs en bruto comprimidos):** Almacenamiento histórico inmutable en formato binario comprimido (`.log.gz`) orientado a cumplimiento normativo (PCI-DSS, ISO 27001, GDPR) y auditoría de largo plazo (ej. 365 días). No permite consultas rápidas en *Log View* hasta que se reconstruye o importa temporalmente.
   - **Analytics Logs (Base de datos SQL indexada):** Registros parseados e insertados en tablas PostgreSQL particionadas por ADOM y fecha (ej. 30 a 90 días). Alimenta en tiempo real *Log View*, *FortiView*, *SOC Event Monitor*, *Reports* y el motor de *IOC Detection*.
4. **ADOMs y Gestión de Cuotas (Disk Quotas):** Al igual que FortiManager, FortiAnalyzer segmenta dispositivos y datos por **ADOM**. Cada ADOM tiene una cuota total de disco asignada y una proporción configurable entre **Analytics** y **Archive** (por defecto típicamente **70% Analytics / 30% Archive**). Cuando un ADOM alcanza su umbral de cuota (95%+), FortiAnalyzer aplica la política de retención configurada (*Overwrite oldest logs* o *Stop logging*).

---

## 2. Comparativa Técnica: Analyzer Mode vs. Collector Mode y Políticas de Retención

| Criterio Arquitectónico | FortiAnalyzer — Analyzer Mode | FortiAnalyzer — Collector Mode |
| :--- | :--- | :--- |
| **Función Principal** | Almacenamiento, indexación SQL, correlación SIEM, IOC, Reportes y Playbooks | Ingesta de alta velocidad en borde/región y reenvío (*Log Forwarding*) hacia Analyzer |
| **Inserción en Base de Datos SQL** | **Activa** (`sqlplugind` indexa tablas Analytics por ADOM) | **Deshabilitada** (cero carga de indexación SQL local) |
| **Visibilidad en FortiView / Log View** | Completa en tiempo real sobre ventana de retención Analytics | Limitada (solo archivos en tránsito o envío directo sin analítica) |
| **Capacidad de Logs/Segundo (Hardware)** | Limitada por IOPS de disco necesarios para escritura simultánea en PostgreSQL | Hasta **3x–5x mayor** capacidad de ingesta en el mismo hardware |
| **Casos de Uso Ideales** | Sede central SOC, análisis forense, generación de reportes ejecutivos | Regiones remotas con enlaces lentos, agregación de múltiples sucursales antes de cruzar WAN |

### Gestión de Cuotas de Disco: Analytics vs. Archive

| Capa de Almacenamiento | Formato y Ubicación | Costo de Disco / CPU | Velocidad de Consulta | Retención Típica Empresarial |
| :--- | :--- | :--- | :--- | :--- |
| **Analytics (SQL DB)** | Tablas PostgreSQL indexadas en `/var/log/fwlog/db` | Alto (requiere índices B-Tree/BRIN y mayor espacio por registro) | Sub-segundo a segundos en *Log View* y *FortiView* | 30 a 90 días (ventana activa de investigación SOC) |
| **Archive (Raw Logs)** | Archivos binarios comprimidos LZ4/GZIP | Muy bajo (compresión típica 5:1 a 10:1) | No consultable directamente; requiere *Fetch/Re-index* o descarga | 180 a 730 días (retención legal y auditoría forense) |

---

## 3. Correlación SIEM, IOC Detection, Event Handlers y Playbooks SOAR

El valor diferencial de FortiAnalyzer como plataforma **SOC SIEM** en NSE 5 reside en tres motores analíticos integrados que transforman millones de líneas de log en incidentes accionables:

### A. Event Handlers y Generación de Incidentes
Un **Event Handler** actúa como regla de correlación continua sobre el flujo de logs entrantes en la base de datos Analytics. Puede agrupar eventos por filtros específicos (por ejemplo, `subtype="ips"` con `severity="critical"`, o múltiples `action="failed"` en `logid="0101039424"` de VPN desde la misma IP origen en menos de 5 minutos), asignar una severidad normalizada y disparar alertas hacia correo, SNMP, Syslog externo o un **Incident** dentro del módulo *SOC -> Incidents*.

### B. Indicators of Compromise (IOC) y Outbreak Detection
Mediante suscripción activa a **FortiGuard IOC Service**, FortiAnalyzer compara retrospectivamente y en tiempo real los logs de tráfico Web Filter, DNS Filter, IPS y Traffic Logs contra listas actualizadas diariamente de dominios C2, IPs maliciosas y hashes de malware conocidos. Si un endpoint interno (`10.20.4.55`) consultó un dominio que hoy fue clasificado como C2 de ransomware, el motor IOC marca ese host como **Infected** con un puntaje de amenaza (*Threat Score*), indicando el primer y último contacto observado incluso si la firma no existía en el momento inicial del tráfico.

### C. Fabric Connectors y Playbooks (Automatización SOAR)
A través de **Playbooks**, FortiAnalyzer automatiza la contención ante incidentes críticos sin esperar intervención manual a las 03:00 AM:
- **Trigger (Disparador):** Creación de un evento por *Event Handler* (ej. detección IOC de alta confianza o ataque de fuerza bruta SSH).
- **Tasks (Tareas):** Consultar información adicional del endpoint, enriquecer con VirusTotal/FortiGuard, enviar notificación a Slack/Teams/Ticket ITSM y ejecutar la acción **`Quarantine Endpoint`** mediante el **FortiOS / FortiManager Connector**, bloqueando la dirección MAC/IP del equipo comprometido en el FortiGate o FortiSwitch más cercano.

---

## 4. Configuración Real en FortiGate y FortiAnalyzer CLI + Diagnósticos

### Bloque 1: Configuración de Envío OFTP Confiable en FortiGate hacia FortiAnalyzer

```cisco
config log fortianalyzer setting
    set status enable
    set server "10.10.250.20"
    set source-ip "10.10.254.2"
    set upload-option realtime
    set reliable enable
    set enc-algorithm high
    set certificate-verification enable
    set interface-select-method auto
end

config log fortianalyzer filter
    set severity information
    set forward-traffic enable
    set local-traffic enable
    set anomaly enable
    set voip enable
    set filter-type include
end
```

Verificación de conectividad OFTP y cola de buffer local en el FortiGate:

```text
FGT-EDGE-01 # execute log fortianalyzer test-connectivity
FAZ IP: 10.10.250.20
Registration: registered
Connection: allow
Disk Usage: 120.4 MB / 50000.0 MB
Queue Status: 0 logs queued in memory, 0 logs queued on disk
TLS Status: TLSv1.3 established (OFTP)

FGT-EDGE-01 # diagnose test application miglogd 6
faz global setting:
  status=1 server=10.10.250.20:514 reliable=1 enc=high
  realtime=1 sent=4829104 failed=0 cached=0
```

### Bloque 2: Configuración de ADOMs, Cuotas SQL y Modo Operativo en FortiAnalyzer CLI

```cisco
config system global
    set adom-status enable
    set faz-status analyzer
    set log-checksum md5
    set enc-algorithm high
end

config system locallog setting
    set status enable
    set severity information
end

config system log adom-quota "ADOM-CORP-74"
    set log-disk-quota 204800
    set analytics-pct 75
    set archive-pct 25
    set disk-full overwrite
end
```

### Bloque 3: Comandos `diagnose` y `execute` Críticos de Troubleshooting en FortiAnalyzer

```text
FAZ-SOC # diagnose log device
Device Name          Device ID        Used Space(Quota)    Logs/Sec   Status
FGT-HQ-PRIMARY       FGT100F0001234   48.2 GB (200 GB)     1,420      Connected (OFTP TLS)
FGT-BRANCH-04        FGT60F00099812   4.1 GB  (200 GB)     85         Connected (OFTP TLS)
Total Devices: 2, Total Log Rate: 1,505 logs/sec

FAZ-SOC # diagnose test application oftpd 3
oftpd connections:
  10.10.254.2:41892  devid=FGT100F0001234  adom=ADOM-CORP-74  rx_pkts=982411  state=ESTAB
  10.10.254.14:55210 devid=FGT60F00099812  adom=ADOM-CORP-74  rx_pkts=142810  state=ESTAB

FAZ-SOC # diagnose sql status sqlplugind
SQL Daemon Status: Running
ADOM [ADOM-CORP-74]: DB Insert Rate: 1,498 rows/sec | Pending Log Queue: 0 files
Last Archive Rollup: 2026-12-08 19:30:00 (Healthy)

FAZ-SOC # execute sql-local rebuild-adom ADOM-CORP-74
Warning: Rebuilding SQL database will re-index logs from archive for ADOM-CORP-74.
```

---

## 5. Escenario Práctico Resuelto: Detección IOC y Contención Automatizada de Ransomware

### Contexto Operativo

Durante la madrugada, una estación de trabajo de contabilidad (`10.20.30.88`) ubicada detrás de `FGT-HQ-PRIMARY` ejecuta un documento adjunto malicioso. Aunque el payload inicial evadió la firma antivirus tradicional en el correo, 20 minutos después el malware comienza a resolver un dominio DGA (`sync-update-7741.xyz`) y a escanear internamente los puertos SMB (`TCP 445`) de servidores de archivos. Se requiere diseñar el flujo completo en FortiAnalyzer para detectar el incidente, evidenciar el alcance en SQL y contener automáticamente el equipo sin intervención humana inmediata.

### Resolución Paso a Paso

1. **Garantía de Telemetría Completa en FortiGate:** Se verificó que las políticas internas y salientes hacia Internet tuvieran `set logtraffic all` y perfiles activos de **DNS Filter**, **Web Filter** e **IPS** con envío en tiempo real (`upload-option realtime`) vía OFTP hacia FortiAnalyzer.
2. **Detección Multietapa (IOC + Event Handler):**
   - Al actualizarse el paquete FortiGuard IOC en FortiAnalyzer, el motor **IOC** detecta la consulta DNS/HTTPS hacia `sync-update-7741.xyz` en los logs de `ADOM-CORP-74`, asignando al host `10.20.30.88` la etiqueta *Compromised Host* con severidad **Critical**.
   - Paralelamente, un **Event Handler** personalizado (`EH-LATERAL-SMB-SCAN`) correlaciona más de 50 eventos de tráfico bloqueado o permitido hacia puerto `445/TCP` originados desde un mismo `srcip` hacia más de 10 `dstip` distintos en una ventana de 2 minutos, disparando un incidente de movimiento lateral.
3. **Ejecución del Playbook SOAR (`PB-AUTO-QUARANTINE-HOST`):** El disparador `IOC_EVENT_CREATED` inicia el Playbook en FortiAnalyzer:
   - **Paso 1:** Ejecuta una consulta SQL automatizada (*Run Report / Get Log*) extrayendo todas las IPs destino contactadas por `10.20.30.88` en las últimas 4 horas para preservar evidencia forense.
   - **Paso 2:** Invoca el **FortiOS Connector** apuntando a `FGT-HQ-PRIMARY` ejecutando la acción *Ban IP / Quarantine Host* durante 24 horas (o hasta liberación manual por el SOC), aislando el endpoint del acceso a servidores internos y salida a Internet.
   - **Paso 3:** Envía un webhook JSON hacia el canal de alertas del SOC con el ID del incidente, nombre de usuario FSSO asociado (`m.gomez`) y el resumen del tráfico bloqueado para que el equipo de respuesta reimagenice el equipo al inicio de la jornada.

---

## 6. Errores Comunes y Troubleshooting en Producción

1. **El FortiGate muestra `Failed to connect to FortiAnalyzer` o el dispositivo queda en `Unregistered`:**
   - *Síntoma:* Los logs se acumulan en la caché local del FortiGate (`Queue Status` creciendo) y no aparecen en FortiAnalyzer.
   - *Causa raíz:* El puerto **TCP 514** está bloqueado por un firewall intermedio; la IP origen (`source-ip`) del FortiGate no coincide con una ruta válida hacia FAZ; el certificado del FortiGate/FAZ expiró o existe desajuste de algoritmos TLS (`enc-algorithm`), o el dispositivo no fue autorizado dentro del ADOM correcto en FortiAnalyzer (*Device Manager -> Unauthorized*).
   - *Diagnóstico:* Ejecutar `diagnose sniffer packet any "port 514" 4` en ambos extremos y `diagnose debug application oftpd 255` en FortiAnalyzer para ver el error exacto del handshake TLS o rechazo de registro.
2. **Los logs llegan a FortiAnalyzer (`oftpd` recibe paquetes), pero no aparecen en *Log View* ni en *FortiView*:**
   - *Síntoma:* El contador de disco Archive crece, pero *Log View* aparece vacío o congelado con varias horas de retraso.
   - *Causa raíz:* El demonio `sqlplugind` está saturado por falta de IOPS en disco (almacenamiento lento HDD en lugar de SSD/NVMe en máquinas virtuales), la cuota **Analytics** del ADOM llegó al 100% con política `Stop logging`, o hubo un fallo de sincronización NTP entre FortiGate y FortiAnalyzer (logs llegando con fecha en el futuro o pasado fuera de la ventana consultada en GUI).
   - *Diagnóstico:* Revisar `diagnose sql status sqlplugind` buscando una cola `Pending Log Queue` creciente y verificar `get system status` / `execute time` para confirmar sincronización NTP exacta.
3. **Reportes programados salen en blanco (*No data found*) pese a existir tráfico en Log View:**
   - *Síntoma:* El reporte PDF semanal llega vacío o con tablas en cero.
   - *Causa raíz:* El filtro de dispositivo dentro del reporte apunta al nombre antiguo del firewall o al ADOM incorrecto; el *Dataset SQL* consulta un campo disponible solo en `logtype="traffic"` cuando se aplicó sobre logs `utm`; o los logs del periodo consultado ya rotaron fuera de la ventana **Analytics** hacia **Archive** (los reportes solo consultan la base SQL Analytics, nunca archivos Archive comprimidos).
   - *Solución:* Probar el *Dataset* manualmente mediante la función **Test** en *Reports -> Report Definitions -> Datasets* especificando un rango de 24 horas reciente y verificar la proporción `analytics-pct` vs. días de retención reales.
4. **Fallo de Playbooks de cuarentena contra FortiGate gestionado por FortiManager:**
   - *Síntoma:* El Playbook falla al ejecutar `Quarantine Host` indicando error de permisos o pérdida de sincronía.
   - *Causa raíz:* El conector de FortiAnalyzer apunta con credenciales de solo lectura en FortiGate o no tiene configurado el flujo adecuado cuando FortiManager administra las políticas. En despliegues con FMG, verificar si la acción usa la API de cuarentena dinámica (*User Quarantine / Ban IP* en tiempo real de FortiOS, que no modifica la configuración permanente gestionada por FMG) con un perfil REST API Admin válido.
5. **Desbordamiento súbito de cuota de disco por activación accidental de `logtraffic all` en políticas de DNS/NTP masivo sin filtrado:**
   - *Síntoma:* La retención de Analytics cae de 45 días a apenas 4 días tras un cambio de política.
   - *Solución:* Revisar el volumen por política en *FortiView -> Traffic -> Policies* o mediante consulta SQL top-N por `policyid`, ajustar logging a `utm` en reglas de infraestructura ruidosa (como saludos BGP/BFD o ICMP de monitoreo) o ampliar la cuota de disco del ADOM tras dimensionar los MB/día promedio.

---

## 7. Checklist de Dominio y Verificación Rápida

- [ ] **Canal OFTP Cifrado y Confiable:** Verificar `enc-algorithm high`, `reliable enable` y `upload-option realtime` en todos los FortiGates, confirmando `Queue Status: 0` en estado normal.
- [ ] **Sincronización NTP Estricta:** Validar que FortiAnalyzer, FortiManager y toda la flota FortiGate compartan los mismos servidores NTP para garantizar correlación exacta de eventos e inserción SQL correcta.
- [ ] **Dimensionamiento de Cuotas ADOM:** Confirmar la relación `Analytics %` vs. `Archive %` por ADOM según los requisitos reales de días de investigación SOC frente a días de cumplimiento normativo.
- [ ] **Event Handlers y Alertas Validadas:** Probar cada *Event Handler* crítico (cambios de administración, fallos HA, detección IPS severa, ataques de fuerza bruta) validando que dispare alertas visibles y/o incidentes SOC.
- [ ] **IOC y Playbooks Probados en Pre-Producción:** Confirmar conectividad activa con FortiGuard IOC Service y validar en laboratorio controlado que los Playbooks de cuarentena ejecutan la contención esperada sin bloquear subredes críticas (servidores DNS, controladores de dominio o gateways).
