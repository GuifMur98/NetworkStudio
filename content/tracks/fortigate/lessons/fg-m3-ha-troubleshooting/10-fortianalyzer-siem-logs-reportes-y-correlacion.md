---
title: "FortiAnalyzer (FAZ): Logging OFTP, Correlación SIEM y Reportes Forenses"
order: 10
duration: 40
objectives:
  - "Configurar el envío de logs desde FortiOS hacia FortiAnalyzer mediante el protocolo OFTP (TCP/514) con cifrado TLS."
  - "Diferenciar Log View, FortiView y Event Handlers para detectar amenazas y anomalías en tiempo real."
  - "Verificar colas de disco local (miglogd) y conectividad log-to-FAZ desde CLI."
examTopics: ["FAZ-OFTP", "SIEM-Logging", "Analytics"]
lab: "fg-16-fortianalyzer-siem-logging"
quiz:
  - q: "¿Qué protocolo y puerto TCP utiliza FortiGate para transmitir logs de tráfico, eventos e IPS hacia FortiAnalyzer?"
    options:
      - "OFTP (Optimized Fabric Telemetry Protocol) cifrado TLS sobre TCP/514"
      - "FTP pasivo TCP/21"
      - "ICMP echo request"
      - "DNS UDP/53"
    answer: 0
    explain: "FortiAnalyzer recibe logs en tiempo real o store-and-upload mediante OFTP en TCP 514."
  - q: "¿Por qué es preferible enviar logs a FortiAnalyzer en lugar de almacenarlos únicamente en el disco flash/RAM de un FortiGate pequeño?"
    options:
      - "Evita desgaste de almacenamiento flash, permite retención prolongada, correlación multi-firewall y reportes ejecutivos/forenses"
      - "Porque FortiGate no puede inspeccionar TCP sin FortiAnalyzer"
      - "Porque FortiAnalyzer actúa como servidor DHCP"
      - "Reduce el MTU de port1"
    answer: 0
    explain: "Centralizar el logging descarga CPU/disco del firewall y habilita búsqueda indexada e incidentes correlacionados."
  - q: "¿Qué comando CLI en FortiOS permite probar inmediatamente la conectividad y estado de registro con FortiAnalyzer?"
    options:
      - "execute log fortianalyzer test-connectivity"
      - "show router bgp"
      - "diagnose hardware nic"
      - "execute ping-options source"
    answer: 0
    explain: "`execute log fortianalyzer test-connectivity` verifica resolución, certificado OFTP, autorización y cuota de logs."
  - q: "¿Qué diferencia existe entre 'Real-time' y 'Store-and-Upload' en `config log fortianalyzer setting`?"
    options:
      - "Real-time envía los logs en el instante en que ocurren; Store-and-Upload los agrupa temporalmente en disco antes de subirlos"
      - "Store-and-Upload descarta todos los logs de seguridad"
      - "Real-time desactiva las políticas UTM"
      - "No existe diferencia de ancho de banda"
    answer: 0
    explain: "En enlaces WAN lentos o intermitentes, Store-and-Upload protege el throughput enviando lotes programados."
---
## Para qué sirve este tema

Sin registro histórico centralizado e inalterable, reconstruir un incidente de seguridad tras un ataque o cumplir auditorías como PCI-DSS, HIPAA o ISO 27001 resulta imposible. Los FortiGates pequeños carecen de disco suficiente para almacenar meses de telemetría, y escribir logs intensivamente en memoria flash local degrada el equipo. **FortiAnalyzer (FAZ)** actúa como plataforma centralizada de logging, analítica y capacidades **SIEM/SOC**, recibiendo eventos en tiempo real desde toda la arquitectura Fortinet mediante el protocolo **OFTP sobre TCP/514**.

## 1. Arquitectura de Logging: OFTP, Modos de Envío y Retención

A diferencia de syslog tradicional sin cifrado ni control de integridad, FortiGate se comunica con FortiAnalyzer usando **OFTP (Optimized Fabric Telemetry Protocol)** sobre **TCP/514** protegido por **TLS**. Cada dispositivo se autentica por su número de serie y certificado, y puede configurarse mediante `set reliable enable` para utilizar confirmación de recepción a nivel de aplicación y evitar pérdida de registros durante ráfagas de tráfico.

| Parámetro en `log fortianalyzer setting` | Opciones principales | Impacto en red, disco y rendimiento |
| :--- | :--- | :--- |
| `upload-option` | `realtime` / `1-minute` / `5-minute` / `store-and-upload` | `realtime` entrega alertas inmediatas al SOC; `store-and-upload` agrupa en disco local para enlaces WAN lentos |
| `reliable` | `enable` / `disable` | `enable` usa TCP con acuse de recibo OFTP (garantiza auditoría sin pérdidas) |
| `enc-algorithm` | `high` / `medium` / `low` | Cifrado TLS para proteger IPs internas, URLs y nombres de usuario en tránsito |
| `certificate-verification` | `enable` / `disable` | Verifica la identidad TLS del FortiAnalyzer para evitar suplantación (*MITM*) |

FortiAnalyzer organiza los registros de forma similar a FortiManager utilizando **ADOMs**, manteniendo dos estados de almacenamiento configurables en *Data Policy*:
- **Analytics Logs (Indexados en SQL):** Permiten búsquedas rápidas en *Log View*, gráficas en *FortiView* y correlación inmediata (por ejemplo últimos 30–90 días).
- **Archive Logs (Comprimidos):** Se guardan comprimidos para retención legal o forense a largo plazo (por ejemplo 365 días) consumiendo mucho menos espacio en disco.

## 2. Configuración CLI y Cola Local (`miglogd`) en FortiGate

En FortiOS 7.x, el demonio encargado de recopilar, filtrar y despachar los logs generados por el kernel y los motores UTM/Proxy hacia disco, memoria o FortiAnalyzer se denomina **`miglogd`**. Si el enlace hacia FortiAnalyzer cae temporalmente y el FortiGate dispone de disco SSD/VM local, `miglogd` almacena los logs en cola de disco (*log buffer*) y los sincroniza automáticamente cuando se restablece el túnel OFTP.

```text
config log fortianalyzer setting
    set status enable
    set server "10.99.0.20"
    set serial "FAZ-VMTM00000002"
    set upload-option realtime
    set reliable enable
    set enc-algorithm high
    set interface-select-method auto
end

config log fortianalyzer filter
    set severity information
    set forward-traffic enable
    set local-traffic enable
    set anomaly enable
end
```

Es importante verificar también las políticas de firewall: aunque FortiAnalyzer esté conectado, una política con `set logtraffic disable` no enviará registros de sesiones permitidas. En producción se utiliza `set logtraffic all` (registro completo de sesiones aceptadas/denegadas) o `set logtraffic utm` (registra solo eventos de seguridad para ahorrar cuota en enlaces muy cargados).

## 3. Analítica en Tres Capas y Verificación CLI

FortiAnalyzer transforma millones de líneas crudas de log en inteligencia accionable para el SOC a través de tres módulos complementarios:

1. **Log View:** Motor de búsqueda forense granular por tipo de log (`Traffic`, `Security` —IPS, Antivirus, Web Filter, App Control—, `Event` —VPN, HA, sistema—). Permite consultas booleanas exactas como `srcip==10.10.10.25 and action=="deny" and dstport==445`.
2. **FortiView:** Panel visual agregado que correlaciona volúmenes de tráfico por *Top Sources*, *Top Destinations*, aplicaciones en la nube, países de riesgo y amenazas bloqueadas, permitiendo hacer *drill-down* hasta la sesión individual.
3. **SOC / Event Handlers & Reports:** Reglas automatizadas que vigilan patrones sospechosos en tiempo real —como 10 fallos consecutivos de autenticación SSL-VPN desde la misma IP, escaneos de puertos IPS o comunicaciones hacia dominios **C2 (Command & Control)**— para disparar incidentes, correos, webhooks o acciones automáticas en el **Security Fabric**. Asimismo, el módulo **Reports** compila informes PDF/HTML ejecutivos y de cumplimiento normativo programados.

Desde el CLI del FortiGate se comprueba tanto la conectividad OFTP y autorización en FAZ como el estado de la cola interna de `miglogd`:

```text
execute log fortianalyzer test-connectivity
diagnose test application miglogd 6
diagnose log kernel-stats
get log fortianalyzer setting
```

En la salida de `execute log fortianalyzer test-connectivity` debes confirmar `Registration: registered` (si aparece *unauthorized*, debes autorizar el serial del FortiGate en *Device Manager* de FortiAnalyzer), el estado `Connection: Up` y el espacio o cuota diaria de logs disponible (`Log Volume`). Con `diagnose test application miglogd 6` revisas si la cola (`queue`) de envío hacia FortiAnalyzer tiene mensajes retenidos por congestión o caída de red.

## Errores comunes

- Configurar `server` en `log fortianalyzer setting` pero olvidar autorizar el dispositivo dentro de **Device Manager -> Unregistered Devices** en FortiAnalyzer, dejando los logs bloqueados sin almacenamiento.
- Dejar `set logtraffic disable` o no registrar las políticas de `Implicit Deny` (`config log setting` -> `set fwpolicy-implicit-log enable`), generando puntos ciegos cuando se investiga tráfico bloqueado.
- Usar el modo `realtime` sobre enlaces satelitales o MPLS altamente saturados con tráfico masivo sin filtro, en lugar de usar `store-and-upload` o `logtraffic utm`.
- Permitir que los logs de **Analytics** llenen el 100 % del disco del FortiAnalyzer sin configurar cuotas adecuadas de *Data Policy*, deteniendo la indexación de nuevas búsquedas.

## Checklist antes de avanzar

- [ ] Configurar `config log fortianalyzer setting` con `upload-option realtime` y `reliable enable` sobre TCP/514.
- [ ] Habilitar `logtraffic all` en políticas y `fwpolicy-implicit-log enable` para visibilidad completa de bloqueos.
- [ ] Validar registro autorizado y flujo activo mediante `execute log fortianalyzer test-connectivity` y `miglogd`.
- [ ] Diferenciar el uso de **Log View**, **FortiView** y **Event Handlers** dentro de una investigación SIEM.
