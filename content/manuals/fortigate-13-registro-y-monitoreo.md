---
title: "FortiGate 13 · Registro, Monitoreo, Syslog, SNMP y FortiAnalyzer"
order: 22
category: "Fortinet FortiGate"
description: "Arquitectura de observabilidad en FortiOS: niveles de severidad de logs, almacenamiento en memoria/disco, envío a FortiAnalyzer y servidores Syslog/SNMPv3."
readTimeMinutes: 25
---

# Manual Técnico: Registro y Monitoreo en FortiGate

## 1. Tipos y Niveles de Logs en FortiOS

Un firewall bien administrado debe auditar tanto el plano de datos como el plano de control:
- **Traffic Logs** (`forward`, `local`, `sniffer`): Registran sesiones permitidas y bloqueadas por políticas de firewall.
- **Security Logs**: Eventos generados por perfiles UTM (Antivirus, Web Filter, IPS, Application Control, DLP).
- **Event Logs**: Cambios de configuración administrativa, estado de túneles VPN, cambios HA, eventos DHCP y OSPF.

### Niveles de Severidad (de 0 a 7):
`0 Emergency` > `1 Alert` > `2 Critical` > `3 Error` > `4 Warning` > `5 Notice` > `6 Information` > `7 Debug`.

---

## 2. Configuración de Syslog Remoto y FortiAnalyzer

```fortigate
# Configurar envío hacia servidor Syslog externo
config log syslogd setting
    set status enable
    set server "10.10.5.50"
    set port 514
    set facility local7
    set format default
end

# Configurar integración con FortiAnalyzer
config log fortianalyzer setting
    set status enable
    set server "10.10.5.60"
    set upload-option realtime
    set reliable enable
end
```

---

## 3. Monitoreo Proactivo con SNMPv3

Para monitoreo seguro en Zabbix, PRTG o LibreNMS sin exponer community strings en texto plano:

```fortigate
config system snmp sysinfo
    set status enable
    set description "FortiGate Perimetral HQ"
    set location "Datacenter Principal"
end

config system snmp user
    edit "snmp_monitor_v3"
        set security-level auth-priv
        set auth-proto sha256
        set auth-pwd "AuthPassSegura2026"
        set priv-proto aes
        set priv-pwd "PrivPassSegura2026"
        set queries enable
        set trap-status enable
    next
end
```

---

## 4. Verificación de Logs desde CLI

```fortigate
# Filtrar y leer logs directamente en terminal
execute log filter category 0
execute log filter field dstport 443
execute log display

# Probar envío de logs a FortiAnalyzer
diagnose test application forticldd 1
```
