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

Cuando una aplicación falla detrás de un FortiGate, revisar reglas en la interfaz gráfica sin evidencia de paquetes hace perder tiempo valioso durante un incidente en producción. FortiOS 7.x incorpora herramientas nativas de kernel extraordinariamente precisas: **`diagnose sniffer packet`** para capturar tramas reales en las interfaces, **`diagnose debug flow`** para seguir paso a paso la decisión interna de enrutamiento, RPF, VIP, NAT y Policy ID, y **`diagnose sys session`** para inspeccionar o limpiar entradas cacheadas en la tabla de sesiones.

## 1. Captura de Paquetes Integrada (`diagnose sniffer packet`)

El sniffer integrado de FortiGate utiliza filtros **BPF (Berkeley Packet Filter)** similares a `tcpdump`. Su sintaxis sigue el formato `diagnose sniffer packet INTERFAZ 'FILTRO' VERBOSIDAD CONTEO TIMESTAMP`.

Un parámetro clave es el nivel de **verbosidad** (del 1 al 6):

| Verbosidad | Información mostrada en consola CLI | Uso recomendado en diagnóstico |
| :--- | :--- | :--- |
| `1` | Cabeceras IP/TCP/UDP/ICMP básicas | Verificación rápida de llegada de paquetes sin saturar consola |
| `2` | Cabeceras IP + volcado hexadecimal/ASCII del payload | Analizar peticiones DNS, HTTP plano o cabeceras de aplicación |
| `4` | Cabeceras IP + **nombre exacto de interfaz (`port1 in`, `port2 out`)** | **Estándar NSE4/NSE7:** confirmar por qué puerto entra y sale el flujo |
| `5` | Verbosidad `4` + volcado completo de payload | Inspección detallada de payload sabiendo interfaz de entrada/salida |
| `6` | Cabeceras + interfaz + cabeceras Ethernet MAC + payload | Diagnóstico L2 (VLAN tags, ARP, MAC virtual FGCP) para exportar a PCAP |

En equipos con aceleración por hardware (NP6/NP7), si una sesión está acelerada (*offloaded* en ASIC), los paquetes posteriores no suben a CPU y el sniffer deja de verlos tras el handshake inicial; desactivar `auto-asic-offload` temporalmente en la política permite observar todo el flujo.

```text
diagnose sniffer packet any "host 192.168.10.10 and (port 443 or icmp)" 4 20 a
```

En la salida, presta atención al sufijo `in` y `out`: si observas `port2 in 192.168.10.10 -> 8.8.8.8` pero **no aparece** ningún `port1 out`, el firewall recibió el paquete en la LAN pero lo descartó internamente o lo enrutó hacia otra interfaz. Para descubrir el motivo exacto necesitas `debug flow`.

## 2. Traza del Kernel con `diagnose debug flow`

Mientras el sniffer responde *"¿entró o salió el paquete?"*, **`diagnose debug flow`** responde *"¿qué decidió exactamente el kernel con ese paquete?"*. Antes de iniciar la traza es indispensable aplicar filtros restrictivos (`addr`, `proto`, `port`) para no saturar la consola ni la CPU del firewall.

```text
diagnose debug reset
diagnose debug flow filter clear
diagnose debug flow filter addr 192.168.10.10
diagnose debug flow filter port 443
diagnose debug flow show function-name enable
diagnose debug flow show iprope enable
diagnose debug console timestamp enable
diagnose debug flow trace start 25
diagnose debug enable
```

Una vez reproducido el tráfico fallido, detén inmediatamente la captura con `diagnose debug disable` y `diagnose debug flow trace stop`. Al leer la traza del kernel, los mensajes clave revelan la causa raíz al instante:

| Mensaje en `debug flow` | Causa raíz en FortiOS | Acción correctiva inmediata |
| :--- | :--- | :--- |
| `vd-root:0 received a packet(...) from port2` | Paquete recibido en el VDOM `root` por `port2` | Confirma ingreso correcto al firewall |
| `Find a route: gw-203.0.113.1 via port1` | Lookup exitoso en RIB/FIB | Verifica que la interfaz de salida coincide con tu diseño |
| `reverse path check fail, drop` | Fallo de **RPF** (no hay ruta de retorno válida por esa interfaz) | Corregir asimetría o igualar distancia administrativa |
| `VIP-WEB_DMZ matches` / `DNAT 203.0.113.10->172.16.50.10` | Aplicación correcta de Virtual IP (DNAT) | Confirma traducción entrante antes del routing |
| `Allowed by Policy-5: SNAT` | Aceptado por Política ID 5 con Source NAT aplicado | Si el destino no responde, revisar ruta de vuelta o ISP |
| `Denied by forward policy check (policy 0)` | Impactó **Implicit Deny** (o regla explícita Deny si ID > 0) | Revisar `srcintf`, `dstintf`, `srcaddr`, `dstaddr` y orden |

## 3. Auditoría y Limpieza Segura de Tabla de Sesiones

Como FortiGate es stateful, si corriges una política que antes bloqueaba un tráfico persistente (por ejemplo un ping continuo o un cliente SIP reintentando cada segundo) o modificas una ruta/NAT, la entrada antigua en la tabla de sesiones puede permanecer cacheada con la acción o interfaz anterior.

Para inspeccionar únicamente la sesión afectada y limpiarla sin interrumpir al resto de los usuarios conectados en la red corporativa, se define primero un filtro estricto con `diagnose sys session filter`:

```text
diagnose sys session filter clear
diagnose sys session filter src 192.168.10.10
diagnose sys session filter dport 443
diagnose sys session list
diagnose sys session clear
```

En la salida de `diagnose sys session list`, revisa el campo `policy_id`, `state`, `hook=pre` (DNAT) / `hook=post` (SNAT) y los contadores `npu_state` para verificar si el flujo está siendo inspeccionado por IPS/WAD (`redir`) o acelerado.

## Errores comunes

- Ejecutar `diagnose sys session clear` **sin haber definido antes `diagnose sys session filter`**, borrando de golpe todas las sesiones activas de la empresa (incluyendo VPNs y llamadas VoIP en curso).
- Activar `diagnose debug flow trace start 1000` o `diagnose debug application ... -1` sin filtros en un firewall con alto tráfico y olvidar ejecutar `diagnose debug disable` al terminar, saturando la CPU y consola serial.
- Analizar un problema de conectividad usando únicamente `diagnose sniffer packet ... 1` (sin interfaz `4`), perdiendo de vista por cuál puerto intentó salir o fue descartado el paquete.
- Olvidar ejecutar `diagnose debug flow filter clear` entre pruebas distintas, haciendo creer que el tráfico no llega cuando el filtro anterior sigue apuntando a otra IP.

## Checklist antes de avanzar

- [ ] Usar `diagnose sniffer packet any "FILTRO" 4` para verificar entrada/salida exacta de interfaces.
- [ ] Ejecutar `diagnose debug flow` con filtros limpios y detener siempre con `diagnose debug disable`.
- [ ] Diagnosticar `reverse path check fail, drop` frente a `Denied by forward policy check (policy 0)`.
- [ ] Filtrar siempre con `diagnose sys session filter` antes de ejecutar `diagnose sys session clear`.
