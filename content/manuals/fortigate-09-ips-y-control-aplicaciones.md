---
title: "FortiGate 09 · IPS (Sistema de Prevención de Intrusiones) y Control de Aplicaciones"
order: 18
category: "Fortinet FortiGate"
description: "Detección de exploits y control granular L7 con FortiOS: sensores IPS, filtros por CVE/severidad, mitigación DoS Policies y Application Control de capa 7."
readTimeMinutes: 30
---

# Manual Técnico: IPS y Control de Aplicaciones en FortiGate

## 1. Motor IPS y Protección contra Exploits

El **Sistema de Prevención de Intrusiones (IPS)** de FortiGate analiza el tráfico a nivel de flujo de paquetes buscando firmas de vulnerabilidades conocidas (CVE), desbordamientos de búfer, inyecciones SQL y anomalías de protocolo.

### Recomendaciones de Diseño de Sensores IPS:
- Nunca habilitar "todas las firmas" sin filtrar: degrada CPU y memoria innecesariamente.
- Aplicar filtros específicos por **Target** (`server` para tráfico entrante hacia la DMZ vs `client` para navegación de usuarios), **OS** (Linux/Windows) y **Severity** (`Critical`, `High`).
- Configurar **One-Arm Sniffer** o modo `monitor` durante la primera semana antes de cambiar acciones críticas a `block` / `reset`.

```fortigate
config ips sensor
    edit "IPS_DMZ_SERVERS"
        set comment "Protección específica para servidores expuestos"
        config entries
            edit 1
                set location server
                set severity critical high medium
                set os Linux Windows
                set status enable
                set action block
                set quarantine attacker
            next
        end
    next
end
```

---

## 2. DoS Policies (Protección contra Denegación de Servicio)

Las **IPv4 DoS Policies** se evalúan **antes** de las políticas normales del firewall y protegen tanto al FortiGate como a los servidores internos contra inundaciones SYN (`tcp_syn_flood`), UDP flood, ICMP flood y escaneos de puertos (`port_scan`).

```fortigate
config firewall DoS-policy
    edit 1
        set interface "port1"
        set srcaddr "all"
        set dstaddr "all"
        set service "ALL"
        config anomaly
            edit "tcp_syn_flood"
                set status enable
                set log enable
                set action block
                set threshold 2000
            next
        end
    next
end
```

---

## 3. Application Control (Inspección Profunda L7)

A diferencia del filtrado tradicional por puertos (donde todo corre sobre TCP 443), **Application Control** identifica la firma conductual de más de 5,000 aplicaciones (Tor, BitTorrent, AnyDesk, TeamViewer, YouTube, Slack) independientemente del puerto utilizado:

```fortigate
config application list
    edit "APP_CTRL_CORP"
        config entries
            edit 1
                set category 6
                set action block
            next
            edit 2
                set application 15832
                set action block
            next
        end
    next
end
```

---

## 4. Comandos de Monitoreo del Motor IPS

```fortigate
# Verificar carga de CPU de los procesos ipsengine
diagnose test application ipsmonitor 1

# Estadísticas de firmas disparadas y paquetes bloqueados
diagnose ips anomaly list
```
