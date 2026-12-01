---
title: "FortiGate 11 · SD-WAN con Múltiples Enlaces WAN y SLA Health Checks"
order: 20
category: "Fortinet FortiGate"
description: "Ingeniería de tráfico SD-WAN nativo en FortiOS 7.x: zonas SD-WAN, Performance SLA (latencia, jitter, packet loss), reglas de conmutación automática y balanceo."
readTimeMinutes: 30
---

# Manual Técnico: SD-WAN en FortiGate

## 1. Concepto de Zona Virtual SD-WAN

En lugar de referenciar enlaces WAN individuales (`port1`, `port2`) en docenas de políticas y rutas estáticas, **SD-WAN** agrupa múltiples enlaces físicos y túneles VPN IPsec dentro de una interfaz lógica llamada **SD-WAN Zone** (por defecto `virtual-wan-link`).

### Ventajas Clave:
- **Failover basado en calidad real (Performance SLA)**: No depende solo de que el cable físico caiga; si un ISP sufre 15% de pérdida de paquetes o 250 ms de latencia, FortiGate desvía el tráfico crítico (VoIP, ERP, Videoconferencia) al enlace sano automáticamente.
- **Unificación de políticas**: Una única política de firewall hacia `virtual-wan-link` cubre todos los enlaces WAN miembros.

---

## 2. Configuración Completa de SD-WAN en CLI

```fortigate
config system sdwan
    set status enable
    config zone
        edit "virtual-wan-link"
        next
    end
    config members
        edit 1
            set interface "port1"
            set gateway 203.0.113.1
            set priority 1
        next
        edit 2
            set interface "port2"
            set gateway 198.51.100.1
            set priority 1
        next
    end
    config health-check
        edit "SLA_CLOUD_DNS"
            set server "8.8.8.8" "1.1.1.1"
            set protocol ping
            set interval 1000
            set failtime 3
            set recoverytime 5
            set members 1 2
            config sla
                edit 1
                    set latency-threshold 80
                    set jitter-threshold 20
                    set packetloss-threshold 2
                next
            end
        next
    end
    config service
        edit 1
            set name "VOIP_LOWEST_COST_SLA"
            set mode sla
            set dst "all"
            set src "LAN_CORP"
            config sla
                edit "SLA_CLOUD_DNS"
                    set id 1
                next
            end
            set priority-members 1 2
        next
    end
end
```

---

## 3. Estrategias de Selección de Ruta SD-WAN

1. **Manual**: Fija un miembro preferido explícito.
2. **Best Quality**: Elige en tiempo real el enlace con mejor métrica (latencia, jitter o pérdida de paquetes).
3. **Lowest Cost (SLA)**: Usa los enlaces en orden de prioridad mientras cumplan el SLA definido; solo conmuta si el enlace principal viola el umbral.
4. **Maximize Bandwidth (SLA)**: Reparte sesiones simultáneamente entre todos los enlaces que cumplan el SLA.

---

## 4. Comandos de Verificación SD-WAN

```fortigate
# Estado de miembros, gateways y balance de sesiones
diagnose sys sdwan member

# Resultados en vivo de latencia, jitter y packet loss de los SLA probes
diagnose sys sdwan health-check

# Lista detallada de reglas SD-WAN evaluadas
diagnose sys sdwan service
```
