---
title: "Diagnóstico Experto FortiOS: Packet Sniffer, Debug Flow y Tabla de Sesiones"
order: 8
duration: 45
objectives:
  - "Capturar tramas en vivo usando 'diagnose sniffer packet' con filtros BPF."
  - "Trazar ruta, VIP, NAT y política exacta evaluada en el kernel con 'diagnose debug flow'."
  - "Inspeccionar y limpiar sesiones específicas tras modificar políticas."
examTopics: ["FG-7.1", "FG-7.2"]
lab: "fg-13-troubleshooting-debug-flow"
quiz:
  - q: "¿Qué herramienta CLI revela exactamente por qué fue descartado un paquete ('Denied by forward policy check', 'reverse path check fail')?"
    options:
      - "diagnose debug flow"
      - "get system status"
      - "execute traceroute"
      - "config system global"
    answer: 0
    explain: "debug flow traza paso a paso interfaz entrante, routing, RPF, NAT y policy ID final."
  - q: "En 'diagnose sniffer packet any \"host 10.10.10.5 and icmp\" 4', ¿qué aporta el parámetro '4'?"
    options:
      - "Imprime cabeceras junto con el nombre de la interfaz entrante/saliente"
      - "Limita a 4 paquetes"
      - "Guarda en FTP"
      - "Desactiva UTM"
    answer: 0
    explain: "Verbosidad 4 añade el nombre exacto de interfaz en cada trama capturada."
  - q: "Tras crear una regla ALLOW sobre una sesión persistente que ya estaba cacheada como denegada, ¿cómo forzar re-evaluación?"
    options:
      - "Limpiar las sesiones afectadas filtrando primero con diagnose sys session filter"
      - "Esperar 72 horas"
      - "Cambiar el hostname"
      - "Borrar las VLANs"
    answer: 0
    explain: "Filtrar y limpiar únicamente esa sesión fuerza re-evaluar la política inmediatamente sin cortar otros usuarios."
  - q: "¿Qué indica 'reverse path check fail, drop' en debug flow?"
    options:
      - "Fallo de RPF por ausencia de ruta válida de regreso hacia la IP origen en la interfaz entrante"
      - "Política #1 aceptó el tráfico"
      - "Sesión nueva creada"
      - "PAT aplicado correctamente"
    answer: 0
    explain: "Indica fallo directo de RPF Check por asimetría o ruta faltante."
---
## Para qué sirve este tema

Cuando el tráfico falla detrás de un firewall, adivinar en la GUI hace perder tiempo valioso. En FortiOS dispones de **`diagnose sniffer packet`** y **`diagnose debug flow`** para ver exactamente qué ocurre dentro del kernel en tiempo real.

## 1. Packet Sniffer Integrado

```fortios
diagnose sniffer packet any "host 192.168.10.10 and icmp" 4 10 a
```

- `any`: escucha en todas las interfaces (o indica `port1` / `port2`).
- Verbosidad `4`: cabecera + **nombre exacto de la interfaz**.

## 2. Traza del Kernel (`diagnose debug flow`)

```fortios
diagnose debug flow filter addr 192.168.10.10
diagnose debug flow show function-name enable
diagnose debug flow trace start 20
diagnose debug enable
! ... reproducir tráfico ...
diagnose debug disable
```

| Mensaje en Debug Flow | Diagnóstico Real |
| :--- | :--- |
| `Allowed by Policy-5:` | Política #5 aceptó el flujo |
| `Denied by forward policy check (policy 0)` | Cayó en Implicit Deny; falta regla o `dstaddr` |
| `reverse path check fail, drop` | Fallo RPF; falta ruta de retorno en esa interfaz |
| `VIP-xxx matches` / `SNAT` | Confirma aplicación de DNAT o IP Pool |

## 3. Limpieza Segura de Sesiones

```fortios
diagnose sys session filter clear
diagnose sys session filter dst 192.168.10.10
diagnose sys session list
! diagnose sys session clear
```

## Errores comunes

- Ejecutar `diagnose sys session clear` **sin haber definido antes `filter`**, cerrando todas las conexiones activas.
- Dejar `diagnose debug enable` encendido indefinidamente en producción.

## Checklist antes de avanzar

- [ ] Usar `diagnose sniffer packet ... 4` para comprobar interfaz de entrada y salida.
- [ ] Interpretar `Allowed by Policy-X`, `policy 0` y `reverse path check fail` en `debug flow`.
- [ ] Filtrar siempre antes de ejecutar `diagnose sys session clear`.
