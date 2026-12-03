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
## Visibilidad Centralizada y Cumplimiento con FortiAnalyzer
Sin registro histórico confiable es imposible reconstruir un incidente de seguridad ni cumplir normativas como PCI-DSS o ISO 27001. **FortiAnalyzer (FAZ)** recopila logs de **Traffic, Security (IPS, AV, WebFilter, AppCtrl)** y **System Events** desde toda la infraestructura Fortinet.

## Protocolo OFTP y Modos de Transmisión
FortiOS transmite logs mediante **OFTP sobre TCP/514** autenticado con número de serie y certificado TLS:
```text
config log fortianalyzer setting
    set status enable
    set server "10.99.0.20"
    set upload-option realtime
    set reliable enable
end
```
Activar `set reliable enable` garantiza TCP confiable con acuse de recibo para que no se pierdan registros críticos de auditoría durante picos de tráfico.

## Analítica en Tres Capas
1. **Log View:** Búsqueda granular filtrando por `srcip`, `dstip`, `policyid`, `action` o `utmaction`.
2. **FortiView:** Gráficas top-talkers, aplicaciones consumidoras de ancho de banda, países de origen y amenazas bloqueadas.
3. **SOC / Event Management & Reports:** Reglas **Event Handler** que generan alertas ante port scans, múltiples fallos SSL-VPN o tráfico C2, además de reportes PDF programados.

## Verificación CLI en FortiGate
- `execute log fortianalyzer test-connectivity` verifica si FAZ autorizó al firewall y cuánta cuota diaria queda disponible.
- `diagnose test application miglogd 6` inspecciona la cola interna de envío en el demonio de logging.
