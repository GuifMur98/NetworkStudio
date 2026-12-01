---
title: "FortiGate 14 · Diagnóstico Avanzado y Resolución de Problemas (Flow Debug & Sniffer)"
order: 23
category: "Fortinet FortiGate"
description: "Metodología profesional de troubleshooting en FortiOS: sniffer de paquetes integrado, debug flow paso a paso, análisis de sesiones, CPU/RAM y Conserve Mode."
readTimeMinutes: 35
---

# Manual Técnico: Diagnóstico y Troubleshooting en FortiGate

## 1. El Sniffer de Paquetes Integrado (`diagnose sniffer packet`)

El sniffer nativo funciona de manera similar a `tcpdump`, permitiendo comprobar si un paquete realmente llega a la interfaz física, cómo se traduce (NAT) y por qué interfaz sale:

```fortigate
# Captura de tráfico ICMP o TCP 443 hacia 8.8.8.8 con nombres de interfaz y timestamp
diagnose sniffer packet any 'host 8.8.8.8 and (icmp or port 443)' 4 20 l
```

### Niveles de Verbosidad (4º parámetro):
- `1`: Cabecera IP básica.
- `2`: Cabecera IP + payload de datos en hexadecimal/ASCII.
- `3`: Cabecera Ethernet + IP + payload.
- `4`: Cabecera IP + **nombre de la interfaz de entrada/salida** (el más utilizado para ver ruteo).
- `6`: Todo completo (útil para exportar a formato PCAP para Wireshark).

---

## 2. Debug Flow (`diagnose debug flow`): La Caja Negra del Firewall

Cuando un paquete entra al FortiGate pero es bloqueado o mal enrutado, **Debug Flow** muestra la decisión exacta del kernel (qué política coincidió, qué VIP se aplicó, si falló RPF o si cayó en `Denied by forward policy check 0`):

```fortigate
diagnose debug reset
diagnose debug flow filter clear
diagnose debug flow filter addr 192.168.10.50
diagnose debug flow filter port 443
diagnose debug flow show function-name enable
diagnose debug flow show iprope enable
diagnose debug console timestamp enable
diagnose debug flow trace start 25
diagnose debug enable
```

> Al terminar siempre deshabilitar la depuración con: `diagnose debug disable` y `diagnose debug flow trace stop`.

---

## 3. Diagnóstico de Hardware, Sesiones y Conserve Mode

Si el uso de memoria RAM supera el umbral rojo (por defecto **88%**), FortiGate entra en **Conserve Mode** para evitar un cuelgue del sistema, deteniendo nuevas sesiones proxy o haciendo bypass/fail-open según la configuración:

```fortigate
# Estado de CPU por núcleo y porcentaje de RAM (detectar Conserve Mode)
get system performance status

# Procesos que más CPU/RAM consumen en orden descendente
diagnose sys top 2 20

# Verificar si el equipo entró en Conserve Mode
diagnose hardware sysinfo conserve
```
