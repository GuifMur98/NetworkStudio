---
title: "FortiGate 05 · Inicio de Sesión Único con FSSO (Fortinet Single Sign-On)"
order: 14
category: "Fortinet FortiGate"
description: "Implementación de autenticación transparente FSSO con Active Directory: Collector Agent, Polling Mode vs DC Agent, filtros de grupos y monitoreo en tiempo real."
readTimeMinutes: 25
---

# Manual Técnico: Inicio de Sesión Único (FSSO)

## 1. ¿Cómo funciona FSSO?

**FSSO (Fortinet Single Sign-On)** permite que FortiGate conozca qué usuario de Active Directory ha iniciado sesión en cada estación de trabajo **sin mostrar ningún portal cautivo ni pedir contraseñas adicionales**. Cuando el usuario abre su navegador o accede a recursos de red, el firewall aplica las políticas y perfiles de seguridad correspondientes a su grupo de Active Directory.

```text
[ PC Usuario (10.10.20.45) ] ---> Inicia sesión en Windows ---> [ Domain Controller (AD) ]
                                                                           |
                                                                           | Evento Logon
                                                                           v
[ FortiGate ] <--- TCP 8000 (Usuario jdoe @ 10.10.20.45) <--- [ FSSO Collector Agent ]
```

---

## 2. Modos de Recolección en Active Directory

1. **DC Agent Mode (Recomendado para redes grandes)**: Se instala un ligero agente `.dll` en cada Domain Controller que intercepta eventos de inicio de sesión al instante y los envía al **Collector Agent**.
2. **Polling Mode (Sin agente en DC)**: El Collector Agent (o el propio FortiGate en Agentless Polling Mode) consulta periódicamente los Security Event Logs (Event IDs 4768, 4769, 4624) del Domain Controller vía WMI o WinSecLog.

---

## 3. Configuración del Conector FSSO en FortiGate

```fortigate
config user fsso
    edit "FSSO_COLLECTOR_MAIN"
        set server "10.10.1.20"
        set port 8000
        set password "FSSOSharedSecret2026"
        set ldap-server "AD_CORP_LDAPS"
    next
end

config user group
    edit "GRP_FSSO_FINANZAS"
        set group-type fsso-service
        set member "CN=Finanzas,OU=Departamentos,DC=empresa,DC=local"
    next
end
```

---

## 4. Temporizadores Críticos de FSSO

- **Workstation Verify Interval**: Intervalo en el que el Collector Agent verifica (vía Remote Registry / WMI / ping) si el usuario sigue conectado en la PC.
- **Dead Entry Timeout**: Tiempo tras el cual una sesión FSSO expira si la estación de trabajo no responde al sondeo de verificación.
- **Ignore Users**: Lista recomendada para excluir cuentas de servicio (`SYSTEM`, `svc_backup`, cuentas de impresora) que podrían sobrescribir la sesión del usuario humano en la misma IP.

---

## 5. Verificación y Troubleshooting en CLI

```fortigate
# Ver el estado de conexión con el FSSO Collector Agent
diagnose debug authd fsso server-status

# Listar todos los usuarios e IPs aprendidos por FSSO en memoria
diagnose debug authd fsso list

# Forzar refresco de grupos desde el Collector
execute fsso refresh
```
