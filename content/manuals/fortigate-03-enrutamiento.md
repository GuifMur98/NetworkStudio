---
title: "FortiGate 03 · Enrutamiento Estático, Dinámico (OSPF/BGP) y Policy Routing"
order: 12
category: "Fortinet FortiGate"
description: "Gestión completa de la tabla FIB y RIB en FortiOS: rutas estáticas, rutas por defecto con Blackhole, OSPFv2 multiárea, BGP y Policy-Based Routing (PBR)."
readTimeMinutes: 30
---

# Manual Técnico: Enrutamiento en FortiGate

## 1. Principios de Enrutamiento y RPF (Reverse Path Forwarding)

FortiGate aplica **Reverse Path Forwarding (RPF)** estricto o factible en todas las interfaces entrantes para mitigar spoofing de IP y evitar enrutamiento asimétrico. Si un paquete llega por `port2` con origen `10.10.20.5`, FortiGate verifica en su tabla de rutas si existe una ruta válida hacia `10.10.20.5` saliendo por `port2`. Si no existe ruta hacia el origen por la interfaz entrante, el paquete es descartado por RPF (`reverse path check fail`).

---

## 2. Rutas Estáticas, Distancia y Prioridad

En FortiOS existen dos parámetros clave para desempate y balanceo ECMP en rutas estáticas:
- **Distance (Distancia Administrativa)**: Por defecto `10` para rutas estáticas. Solo las rutas con la menor distancia entran en la FIB activa.
- **Priority**: Por defecto `1`. Cuando dos rutas tienen la misma distancia (ECMP), ambas permanecen activas en la tabla de enrutamiento, pero FortiGate elige la de menor valor de **Priority** (permitiendo además que RPF acepte tráfico de retorno por el enlace secundario).

```fortigate
config router static
    edit 1
        set dst 0.0.0.0 0.0.0.0
        set gateway 203.0.113.1
        set device "port1"
        set distance 10
        set priority 1
    next
    edit 2
        set dst 0.0.0.0 0.0.0.0
        set gateway 198.51.100.1
        set device "port2"
        set distance 10
        set priority 10
    next
    # Ruta Blackhole para evitar bucles con RFC1918 cuando el túnel VPN cae
    edit 3
        set dst 10.0.0.0 255.0.0.0
        set blackhole enable
        set distance 254
    next
end
```

---

## 3. Enrutamiento Dinámico con OSPF

```fortigate
config router ospf
    set router-id 10.255.0.1
    config area
        edit 0.0.0.0
        next
    end
    config network
        edit 1
            set prefix 10.10.0.0 255.255.255.0
            set area 0.0.0.0
        next
    end
    config ospf-interface
        edit "LAN_PASSIVE"
            set interface "port3"
            set passive enable
        next
    end
end
```

---

## 4. Policy-Based Routing (PBR)

El **Policy Routing** permite desviar tráfico basándose en origen, puerto TCP/UDP o protocolo antes de consultar la tabla de rutas estándar:

```fortigate
config router policy
    edit 1
        set input-device "port3"
        set src "192.168.10.0/255.255.255.0"
        set dst "0.0.0.0/0.0.0.0"
        set protocol 6
        set start-port 443
        set end-port 443
        set gateway 198.51.100.1
        set output-device "port2"
    next
end
```

---

## 5. Comandos de Verificación

```fortigate
# Tabla de enrutamiento activa (RIB / FIB)
get router info routing-table all
get router info routing-table details 8.8.8.8

# Estado de vecinos y LSDB de OSPF
get router info ospf neighbor
get router info ospf interface

# Inspeccionar reglas de Policy Routing
diagnose firewall proute list
```
