---
title: "FortiGate 01 · Primeros Pasos con FortiGate (FortiOS 7.x)"
order: 10
category: "Fortinet FortiGate"
description: "Manual práctico para administradores de seguridad: interfaz gráfica y CLI de FortiOS 7.x, arquitectura de interfaces, enrutamiento estático, políticas de firewall y NAT."
readTimeMinutes: 30
---

# Manual Técnico: Primeros Pasos con Fortinet FortiGate

## 1. Arquitectura de FortiOS y Modos de Operación

Los firewalls de nueva generación (**NGFW**) FortiGate de Fortinet operan bajo el sistema operativo **FortiOS**, acelerado por chips de hardware propietarios:
- **Network Processors (NP)**: Aceleran el reenvío de tráfico de red y cifrado IPsec en hardware (FastPath).
- **Content Processors (CP)**: Aceleran la inspección criptográfica SSL/TLS y el análisis de firmas antivirus e IPS.
- **Security Processors (SPU / SOC)**: Combinan CPU y procesadores de seguridad en un único silicio para equipos de acceso.

### Modos de Despliegue:
1. **Modo NAT / Route (Predeterminado)**: El FortiGate actúa como un router de capa 3 con interfaces en diferentes subredes lógicas, realizando enrutamiento e inspección entre zonas.
2. **Modo Transparente (Transparent Mode)**: El FortiGate se inserta en un segmento existente como un puente (bridge) de capa 2 sin modificar las IPs de los routers ni de los servidores.

---

## 2. Acceso Inicial a la Consola y CLI

Por defecto de fábrica, el FortiGate posee la dirección IP **`192.168.1.99`** en el puerto `port1` (o interfaz `mgmt` o `internal`) con máscara `255.255.255.0`.
- **Usuario predeterminado**: `admin`
- **Contraseña predeterminada**: vacía (en blanco). En el primer inicio, FortiOS exige obligatoriamente asignar una contraseña nueva.

### Comandos Esenciales de CLI de FortiOS
A diferencia de Cisco IOS, la jerarquía de comandos de FortiOS se basa en bloques de configuración (`config`, `edit`, `set`, `end`):

```fortigate
# Ver configuración activa completa
get system status
show system interface

# Configurar IP y protocolos de acceso en una interfaz
config system interface
    edit "port1"
        set mode static
        set ip 192.168.1.99 255.255.255.0
        set allowaccess ping https ssh http
        set alias "LAN_ADMIN"
    next
end
```

---

## 3. Interfaces y Zonas de Red

FortiOS organiza las interfaces lógicas para aplicar el principio de menor privilegio:
- **Interfaces Físicas**: Puertos RJ-45 o SFP+ (ej. `port1`, `port2`).
- **Interfaces VLAN**: Subinterfaces 802.1Q asociadas a un puerto físico padre.
- **Zonas de Seguridad (Zones)**: Agrupaciones lógicas de múltiples interfaces que comparten las mismas políticas de seguridad (ej. agrupar `port3` y `port4` en la zona `DMZ_SERVIDORES`).

```fortigate
config system zone
    edit "ZONA_USUARIOS"
        set interface "port2" "port3"
    next
end
```

---

## 4. Enrutamiento Estático en FortiOS

Para que el FortiGate alcance Internet a través de un módem o router de proveedor:

```fortigate
config router static
    edit 1
        set dst 0.0.0.0 0.0.0.0
        set gateway 203.0.113.1
        set device "port1"
    next
end
```

Verificación en la consola:
```fortigate
get router info routing-table all
execute ping 8.8.8.8
```

---

## 5. Políticas de Firewall y NAT

En FortiOS, **todo el tráfico entre interfaces está denegado por defecto** (mediante la regla implícita `Implicit Deny`). Para que el tráfico fluya, es obligatorio crear una política explícita de firewall.

### Anatomía de una Política de Firewall:
Una política en FortiGate requiere definir:
1. Interfaz de entrada (**Incoming Interface**).
2. Interfaz de salida (**Outgoing Interface**).
3. Dirección de origen (**Source Address** - Objeto de dirección).
4. Dirección de destino (**Destination Address**).
5. Horario (**Schedule** - normalmente `always`).
6. Servicio (**Service** - ej. `HTTP`, `HTTPS`, `DNS` o `ALL`).
7. Acción (**Action**: `accept` o `deny`).
8. Traducción de direcciones (**NAT**: activar para salida a Internet).

```fortigate
! 1. Crear el objeto de red para la subred interna
config firewall address
    edit "LAN_CORPORATIVA"
        set subnet 192.168.10.0 255.255.255.0
    next
end

! 2. Crear la política de salida a Internet con NAT activado
config firewall policy
    edit 1
        set name "Salida_Internet_LAN"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "LAN_CORPORATIVA"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
        set nat enable
    next
end
```

---

## 6. Monitoreo y Diagnóstico con FortiView

- **FortiView**: Consola visual de telemetría en tiempo real que muestra orígenes, destinos, aplicaciones, consumo de ancho de banda y amenazas detectadas.
- **Registro de Tráfico (Log & Report)**: Registro detallado de cada sesión permitida o bloqueada por las políticas de firewall.
- **Sniffer de paquetes en CLI**:
  ```fortigate
  diagnose sniffer packet any "host 8.8.8.8 and icmp" 4 0 l
  diagnose debug flow filter addr 192.168.10.50
  diagnose debug flow show console enable
  diagnose debug enable
  ```
