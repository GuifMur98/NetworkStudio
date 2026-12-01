---
title: "FortiGate 12 · Alta Disponibilidad (HA - FGCP Active-Passive y Active-Active)"
order: 21
category: "Fortinet FortiGate"
description: "Diseño de clústeres HA con Fortinet Gateway Clustering Protocol (FGCP): elección de Primary, puertos heartbeat, session pickup, override y monitoreo de enlaces."
readTimeMinutes: 30
---

# Manual Técnico: Alta Disponibilidad (HA) en FortiGate

## 1. Protocolo FGCP y Modos de Clúster

FortiGate utiliza **FGCP (FortiGate Clustering Protocol)** para sincronizar configuraciones, tablas de sesiones activas, túneles IPsec y estado de ruteo entre hasta 4 equipos idénticos:

- **Active-Passive (A-P)**: Un firewall primario (`Primary`) procesa todo el tráfico mientras el secundario (`Secondary`) permanece en espera activa recibiendo réplicas continuas de configuración y sesiones (**Session Pickup**). Es el modo más estable y recomendado.
- **Active-Active (A-A)**: El primario recibe los paquetes y distribuye únicamente la inspección proxy/AV/IPS entre los nodos del clúster mediante MACs virtuales.

---

## 2. Criterios de Elección del Nodo Primary

Cuando el clúster arranca, el nodo **Primary** se selecciona siguiendo estrictamente este orden:
1. **Monitor Interfaces Activas**: El equipo con mayor número de puertos monitoreados en estado `UP`.
2. **HA Uptime** *(si `override` está deshabilitado - por defecto)*: El nodo que lleva más tiempo encendido continuamente (evita flappings innecesarios cuando vuelve un nodo reiniciado).
3. **Prioridad (Priority)**: Valor más alto gana (rango 0–255, por defecto 128). **Nota**: Si `set override enable` está activo, la prioridad se evalúa antes que el uptime.
4. **Número de Serie**: El número de serie mayor desempata al final.

---

## 3. Configuración CLI de Clúster Active-Passive

```fortigate
config system ha
    set group-id 10
    set group-name "CLUSTER_PROD_HQ"
    set mode a-p
    set password ClusterSecret#2026
    set hbdev "port7" 50 "port8" 50
    set session-pickup enable
    set session-pickup-connectionless enable
    set priority 200
    set override disable
    set monitor "port1" "port2"
    set ha-mgmt-status enable
    config ha-mgmt-interfaces
        edit 1
            set interface "mgmt"
            set gateway 10.255.1.1
        next
    end
end
```

> **Buena Práctica:** Configura siempre **dos puertos de Heartbeat dedicados** conectados directamente con cables distintos (sin pasar por un mismo switch si es posible) para evitar escenarios *Split-Brain*.

---

## 4. Comandos de Gestión y Troubleshooting HA

```fortigate
# Estado completo del clúster, sincronización de checksums y uso de CPU/RAM
get system ha status

# Verificar si las configuraciones están 100% sincronizadas (checksums idénticos)
diagnose sys ha checksum cluster

# Conectarse por CLI al nodo secundario desde el nodo primario
execute ha manage 1 admin
```
