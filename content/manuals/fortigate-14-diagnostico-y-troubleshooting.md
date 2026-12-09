---
title: "FortiGate 14 · Diagnóstico Avanzado y Resolución de Problemas (Flow Debug & Sniffer)"
order: 23
category: "Fortinet FortiGate"
description: "Metodología profesional de troubleshooting en FortiOS: sniffer de paquetes integrado, debug flow paso a paso, análisis de sesiones, CPU/RAM y Conserve Mode."
readTimeMinutes: 50
---

# Manual Técnico: Diagnóstico Avanzado y Troubleshooting en FortiGate

Cuando una aplicación empresarial falla en producción o una conexión se interrumpe sin razón aparente, el administrador sin metodología suele probar cambios a ciegas en políticas o rutas, agravando el incidente. Dominar la pila de inspección del kernel en CLI distingue a un operador básico de un ingeniero senior de seguridad y redes. En **FortiOS 7.x**, cada paquete atraviesa una arquitectura híbrida compuesta por tarjetas de red físicas, coprocesadores ASIC (**NP6/NP7** y **CP8/CP9**), el kernel Linux modificado de Fortinet, la tabla de sesiones (*Session Table*) y demonios especializados en espacio de usuario (`ipsengine`, `wad`, `iked`, `miglogd`).

Este manual establece una metodología determinista y secuencial para aislar fallos en producción: primero confirmar la presencia física del paquete en la interfaz mediante el **Sniffer integrado**, segundo rastrear la lógica interna de decisión del firewall mediante **Debug Flow**, tercero auditar el estado vivo en la **Tabla de Sesiones** (incluyendo banderas de aceleración hardware *offload*), y cuarto diagnosticar el consumo de **CPU, memoria RAM, Conserve Mode** y procesos críticos del sistema.

---

## 1. Metodología de Diagnóstico en Cuatro Capas

![Metodología de diagnóstico profundo CLI: Sniffer, Debug Flow y Session Table](/illustrations/manuals/fortigate-14-diagnostico-y-troubleshooting.svg)

Antes de ejecutar comandos aleatorios, sigue este embudo lógico en orden estricto para responder cuatro preguntas concretas:

1. **Capa de Transporte / L2-L3 (`diagnose sniffer packet`):** ¿El paquete llega físicamente a la interfaz entrante del FortiGate? ¿Tiene la etiqueta VLAN 802.1Q esperada? ¿Sale traducido por la interfaz de destino y regresa la respuesta desde el servidor?
2. **Capa de Decisión de Kernel (`diagnose debug flow`):** Si el paquete llega al firewall pero no sale, ¿qué hizo exactamente el kernel con él? ¿Falló la comprobación **RPF** (*Reverse Path Forwarding*), cayó en el **Implicit Deny** (`policy 0`), coincidió con una regla errónea, falló un VIP/DNAT o no encontró ruta en la FIB?
3. **Capa de Estado y Aceleración (`diagnose sys session`):** Si la sesión ya existe, ¿por qué sigue comportándose mal tras un cambio de política o ruta? ¿Está descargada (*offloaded*) al chip NP6/NP7 ocultando paquetes del sniffer de CPU? ¿Qué temporizador de expiración y banderas NAT/helper posee?
4. **Capa de Salud y Recursos (`get system performance` / `diagnose sys top`):** ¿El problema no es de reglas sino de saturación de un núcleo CPU por inspección IPS/WAD, o el equipo entró en **Conserve Mode** por agotamiento de memoria RAM?

---

## 2. El Sniffer Integrado (`diagnose sniffer packet`) y la Aceleración ASIC

El sniffer nativo utiliza sintaxis compatible con `tcpdump` pero añade niveles de verbosidad propios de FortiOS. La sintaxis oficial es:

```text
diagnose sniffer packet <interfaz|any> '<filtro_pcap>' <verbosidad_1_a_6> <conteo_0_ilimitado> <timestamp_l_a>
```

| Verbosidad | Información Mostrada | Cuándo Emplearla en Producción |
| :---: | :--- | :--- |
| **`1`** | Cabecera IP origen/destino, protocolo, puertos y flags TCP | Verificación rápida de conectividad sin ruido visual |
| **`2`** | Cabecera IP + volcado hexadecimal y ASCII del payload L4/L7 | Inspeccionar cabeceras DNS, errores HTTP en texto claro o payloads SIP |
| **`3`** | Cabecera Ethernet (MAC origen/destino, Ethertype, **VLAN ID**) + IP + payload | Diagnosticar errores de trunking 802.1Q, bucles L2 o discrepancias de MAC virtual HA |
| **`4`** | Cabecera IP + **nombre exacto de interfaz y dirección (`port3 in`, `port1 out`)** | **Más utilizada en campo:** confirma en una sola línea entrada, NAT y salida por interfaz |
| **`5`** | Cabecera Ethernet + nombre de interfaz + IP + payload | Combinar verificación de VLAN/MAC con dirección de interfaz |
| **`6`** | Trama completa con interfaz + MAC + payload completo en formato compatible | Exportar la salida SSH con el script `fgt2eth.pl` hacia un archivo `.pcap` para analizar en **Wireshark** |

> **El efecto ciego del Hardware Offload (NP6 / NP7):** Este es el tropiezo número uno en producción. El primer paquete (`SYN`, `SYN-ACK`) de una sesión atraviesa la CPU de FortiGate para evaluar políticas y crear la entrada en la tabla de sesiones, por lo que el sniffer los captura perfectamente. Sin embargo, si la política es *Flow-based* sin inspección profunda bloqueante en CPU, el chip **Network Processor (NP6/NP7)** descarga la sesión (*offload*): los paquetes subsiguientes viajan directo de puerto a puerto por silicio **sin pasar por la CPU**, desapareciendo del `diagnose sniffer packet` aunque el tráfico fluya perfectamente. Para depurar flujos completos temporalmente, deshabilita `set auto-asic-offload disable` dentro de la política afectada (solo en ventana de diagnóstico y revertir después) o fuerza tráfico nuevo limpiando la sesión.

```fortigate
# Capturar tráfico hacia 10.50.10.20 mostrando interfaz de entrada/salida y hora local (l)
FGT-CORE # diagnose sniffer packet any 'host 10.50.10.20 and (icmp or port 443)' 4 10 l
interfaces=[any]
filters=[host 10.50.10.20 and (icmp or port 443)]
2026-12-08 11:02:14.112041 port3 in 192.168.10.50.52104 -> 10.50.10.20.443: syn 31948120
2026-12-08 11:02:14.112198 port1 out 203.0.113.10.52104 -> 10.50.10.20.443: syn 31948120
2026-12-08 11:02:14.139840 port1 in 10.50.10.20.443 -> 203.0.113.10.52104: syn 99812401 ack 31948121
2026-12-08 11:02:14.139912 port3 out 10.50.10.20.443 -> 192.168.10.50.52104: syn 99812401 ack 31948121

# Capturar negociación IPsec (IKE UDP 500/4500 y ESP protocolo 50) en WAN
FGT-CORE # diagnose sniffer packet port1 'port 500 or port 4500 or proto 50' 4 0 l
```

Observa cómo en las cuatro líneas anteriores se comprueba en segundos todo el ciclo: entrada por `port3` desde `192.168.10.50`, salida por `port1` traducida con SNAT a `203.0.113.10`, retorno del servidor por `port1` y entrega final al cliente por `port3`.

---

## 3. Debug Flow (`diagnose debug flow`): La Caja Negra del Kernel

Cuando el sniffer muestra `port3 in` pero nunca aparece `port1 out`, significa que el kernel descartó o desvió el paquete internamente. **Debug Flow** imprime cada función C del kernel que evalúa el paquete:

```fortigate
# Secuencia completa y segura de Debug Flow (siempre con filtros estrictos)
diagnose debug reset
diagnose debug flow filter clear
diagnose debug flow filter addr 192.168.10.50
diagnose debug flow filter port 443
diagnose debug flow show function-name enable
diagnose debug flow show iprope enable
diagnose debug console timestamp enable
diagnose debug flow trace start 20
diagnose debug enable
```

### Lectura e Interpretación de una Traza Real

```text
2026-12-08 11:10:05 id=65308 trace_id=412 func=print_pkt_detail line=5892 msg="vd-root:0 received a packet(proto=6, 192.168.10.50:54012->10.50.10.20:443) tun_id=0.0.0.0 from port3. flag [S], seq 1842100, ack 0, win 64240"
2026-12-08 11:10:05 id=65308 trace_id=412 func=init_ip_session_common line=6078 msg="allocate a new session-00a4c12e, tun_id=0.0.0.0"
2026-12-08 11:10:05 id=65308 trace_id=412 func=vf_ip_route_input_common line=2605 msg="find a route: flag=04000000 gw-203.0.113.1 via port1"
2026-12-08 11:10:05 id=65308 trace_id=412 func=__iprope_fwd_check line=812 msg="iprope_in_check() check failed on policy 0, drop"
```

La última línea expone de inmediato la causa exacta: **`iprope_in_check() check failed on policy 0, drop`** (el paquete no coincidió con ninguna regla de firewall aceptada y cayó en el *Implicit Deny*, o `policy 0`).

| Mensaje Clave en Debug Flow | Significado Exacto del Kernel | Acción Correctiva en Producción |
| :--- | :--- | :--- |
| `reverse path check fail, drop` | Fallo de **RPF (*Reverse Path Forwarding*)**: no existe ruta activa de retorno hacia la IP origen a través de la interfaz por donde llegó el paquete | Añadir ruta hacia la subred origen por esa interfaz, corregir enrutamiento asimétrico o habilitar `set asymroute enable` (solo si el diseño asimétrico es inevitable) |
| `iprope_in_check() check failed on policy 0, drop` / `Denied by forward policy check` | Ninguna política explícita coincidió con interfaz origen/destino, IPs o servicio; descartado por **Implicit Deny** | Revisar `srcintf`, `dstintf` (zona SD-WAN), objetos `srcaddr`/`dstaddr`, horario y orden Top-Down de políticas |
| `Denied by policy 15 (check)` | Coincidió explícitamente con la política `15` configurada con `action deny` (o bloqueado por local-in policy) | Evaluar si la regla de bloqueo es legítima o reordenar excepciones arriba |
| `find a route: flag=80000000 gw-0.0.0.0 via root` | La IP destino pertenece localmente al propio FortiGate (tráfico **local-in**) | Revisar `allowaccess`, `local-in-policy` o VIPs mal definidos |
| `Allowed by Policy-10: SNAT` | Aceptado por política `10` y aplicada traducción de origen (`SNAT`) | Flujo saliente correcto; si no hay respuesta, investigar firewall aguas abajo o ISP |
| `iprope_dnat_check() ... new dst` | Coincidencia exitosa con **Virtual IP (DNAT)** antes del lookup de política | Verificar que la política de firewall entrante usa el **objeto VIP** como `dstaddr`, no la IP privada cruda (en FortiOS 7.x estándar) |

```fortigate
# ¡OBLIGATORIO AL TERMINAR! Detener traza y limpiar filtros para liberar CPU
diagnose debug flow trace stop
diagnose debug disable
diagnose debug reset
```

---

## 4. Auditoría Profunda de la Tabla de Sesiones (`diagnose sys session`)

El firewall es un dispositivo *stateful*: los cambios en políticas de firewall o rutas no destruyen automáticamente las sesiones UDP o TCP largas ya establecidas (salvo en ciertos casos explícitos), por lo que un túnel VoIP, ping continuo o sesión BGP puede seguir utilizando la política vieja o la ruta anterior hasta que expire o sea limpiada.

```fortigate
# Filtrar sesiones por IP origen y puerto destino antes de listar (evita volcar millones de líneas)
diagnose sys session filter clear
diagnose sys session filter src 192.168.10.50
diagnose sys session filter dport 443
diagnose sys session list
```

### Anatomía de una Entrada Real de Sesión

```text
session info: proto=6 proto_state=01 duration=42 expire=3557 timeout=3600 flags=00000000 sockflag=00000000 sockport=0 av_idx=0 use=3
origin-shaper=
reply-shaper=
per_ip_shaper=
class_id=0 ha_id=0 policy_dir=0 tunnel=/ vlan_cos=0/255
state=log may_dirty npu
statistic(bytes/packets/allow_err): org=1840/14/1 reply=9420/12/1 tuples=2
tx speed(Bps/kbps): 43/0 rx speed(Bps/kbps): 224/1
orgin->sink: org pre->post, reply pre->post dev=17->5/5->17 gwy=203.0.113.1/192.168.10.50
hook=post dir=org act=snat 192.168.10.50:54012->10.50.10.20:443(203.0.113.10:54012)
hook=pre dir=reply act=dnat 10.50.10.20:443->203.0.113.10:54012(192.168.10.50:54012)
pos/(before,after) 0/(0,0), 0/(0,0)
misc=0 policy_id=10 pol_uuid_idx=14829 auth_info=0 chk_client_info=0 vd=0
serial=00a4c12e tos=ff/ff app_list=0 app=0 url_cat=0
rpdb_link_id=00000000 ngfwid=n/a
npu_state=0x000c00
no_ofld_reason:  offload
```

Campos críticos que todo ingeniero debe saber leer de inmediato:
- **`proto_state=01`:** En TCP (`proto=6`), `01` equivale a sesión establecida (`ESTABLISHED`). En UDP (`proto=17`), `01` indica tráfico bidireccional visto (si dice `00`, el destino nunca respondió).
- **`state=log may_dirty npu`:** `log` indica generación de log al cerrar; `may_dirty` significa sesión válida en evaluación de políticas; **`npu`** confirma que la sesión está acelerada por el procesador de red ASIC. (Si aparece `redir` o `local`, está siendo procesada por el proxy `wad` o es tráfico local).
- **`hook=post dir=org act=snat ...`:** Confirma exactamente qué IP pública fue asignada por SNAT (`203.0.113.10`) y qué `policy_id=10` autorizó el flujo.
- **`no_ofld_reason`:** Si una sesión no se acelera por ASIC, este campo explica el motivo exacto (por ejemplo, `helper`, `proxy-based inspection`, `redirection to WAD`, `disabled by policy`).

> **Precaución extrema con `diagnose sys session clear`:** Si ejecutas `diagnose sys session clear` **sin haber definido antes un filtro** (`diagnose sys session filter ...`), **destruirás el 100 % de las sesiones activas de toda la empresa**. Verifica siempre los filtros activos ejecutando primero `diagnose sys session filter` sin argumentos antes de lanzar `clear`.

---

## 5. Salud del Sistema, CPU por Núcleo, Demonios y Conserve Mode

Un firewall sano puede empezar a descartar paquetes o ralentizar la navegación cuando el uso de memoria RAM supera los umbrales de protección interna (**Conserve Mode**) o cuando un demonio en espacio de usuario (`wad` para proxy HTTP/SSL o `ipsengine` para IPS/App Control) satura al 99 % un único núcleo de CPU.

### Umbrales Oficiales de Memoria RAM y Conserve Mode

| Umbral por Defecto (`config system global`) | Parámetro CLI | Estado del Sistema | Impacto Directo en el Tráfico |
| :---: | :--- | :--- | :--- |
| **82 %** | `memory-use-threshold-green` | Salida de Conserve Mode | Recupera el comportamiento normal cuando la RAM libre vuelve a superar el 18 % |
| **88 %** | `memory-use-threshold-red` | **Conserve Mode Activo** | El proxy `wad` y AV suspenden la inspección en nuevas sesiones según `av-failopen` (`pass` deja pasar sin escanear; `one-shot` bloquea); se bloquean cambios en configuración por GUI/CLI para proteger la estabilidad |
| **95 %** | `memory-use-threshold-extreme` | **Extreme Conserve Mode** | El kernel comienza a **descartar nuevas sesiones de firewall** por completo para evitar un *kernel panic* y colapso del equipo |

```fortigate
# 1. Revisar uso agregado de CPU (user/sys/idle), RAM y sesiones activas
FGT-CORE # get system performance status
CPU states: 4% user 2% system 0% nice 94% idle 0% iowait 0% irq 0% softirq
CPU0 states: 12% user 3% system 0% nice 85% idle ...
Memory: 4042188k total, 2182780k used (54.0%), 1859408k free (46.0%)
Average network usage: 184210 / 245910 kbps in 1 minute
Average sessions: 42190 sessions in 1 minute
Uptime: 114 days, 08 hours, 41 minutes

# 2. Verificar estado exacto de Conserve Mode y umbrales configurados
FGT-CORE # diagnose hardware sysinfo conserve
memory conserve mode:                        off
total RAM:                                   3947 MB
memory used:                                 2131 MB   54% of total RAM
memory freeable:                             412 MB    10% of total RAM
memory used + freeable threshold extreme:    3749 MB   95% of total RAM
memory used threshold red:                   3473 MB   88% of total RAM
memory used threshold green:                 3236 MB   82% of total RAM

# 3. Identificar qué demonio consume CPU o memoria (muestras cada 2 s, top 15 procesos)
FGT-CORE # diagnose sys top 2 15
Run Time:  114 days, 8 hours and 41 minutes
0U, 0N, 1S, 99I, 0WA, 0HI, 0SI, 0ST; 3947T, 1815F
         wad      214      S       8.4     14.2
   ipsengine      188      R      14.1      9.8
     miglogd      152      S       1.2      3.1
```

---

## 6. Escenario Práctico Resuelto: Caída de Latencia Web y Conserve Mode Intermitente

**Contexto:** Usuarios de la sede central reportan páginas web cargando en 15–20 segundos y errores ocasionales *"Connection Reset"* a las 11:00 a.m., hora pico de operación. El monitoreo básico muestra CPU promedio global en 35 %, lo que desconcierta al equipo de soporte.

**Paso 1 — Inspección de CPU por núcleo y procesos (`diagnose sys top`):** Al ejecutar `get system performance status`, se observa que aunque el promedio es 35 %, `CPU0` está al `99% user` y `diagnose sys top 2 15` muestra varios procesos `wad` al `99.1%` consumiendo el `48 %` de la RAM total, mientras `diagnose hardware sysinfo conserve` indica `memory conserve mode: on (red)` con `memory used: 89%`.

**Paso 2 — Correlación con políticas Proxy-based vs Flow-based:** Al auditar `config firewall policy`, se descubre que la política principal de salida a Internet (`LAN_TO_WAN`) fue configurada en **`inspection-mode proxy`** con inspección SSL profunda (`deep-inspection`) y Antivirus/DLP sobre tráfico de streaming/actualizaciones de Windows y Microsoft 365 sin exclusiones, obligando a que el demonio `wad` almacene en RAM búferes completos de archivos grandes.

**Paso 3 — Mitigación inmediata y corrección definitiva:**
1. En emergencia para salir de *Conserve Mode* sin reiniciar el equipo: ejecutar temporalmente `diagnose test application wad 99` (reinicia únicamente los procesos worker del proxy `wad` liberando memoria fugada/fragmentada en segundos sin botar túneles IPsec ni rutas).
2. Excluir tráfico masivo confiable (`Microsoft-Office365`, `Windows-Update`, `Zoom`) mediante reglas de bypass SSL o `certificate-inspection`.
3. Migrar políticas de tráfico general que no requieran características exclusivas de proxy (como ICAP o SSH/FTP proxy avanzado) hacia **`inspection-mode flow`** para aprovechar la aceleración paralela del ASIC **NP6/NP7** y **CP9**.

---

## Errores Comunes y Troubleshooting en Producción

1. **Olvidar detener `diagnose debug enable` antes de cerrar la sesión SSH:** Aunque cierres PuTTY/SecureCRT, el buffer de debug sigue activo consumiendo ciclos de CPU si no ejecutaste `diagnose debug disable` y `diagnose debug reset`. Ejecuta siempre el comando de limpieza explícitamente antes de salir.
2. **Ejecutar `diagnose debug flow` sin filtro (`filter addr`):** En un firewall con 50,000 sesiones simultáneas, lanzar `trace start` sin filtro colapsa la terminal SSH y puede impactar la respuesta del plano de control. Define siempre `addr`, `proto` o `port` antes de iniciar la traza.
3. **Diagnosticar "no hay respuesta" mirando solo `sniffer` sobre sesiones `offloaded`:** Si ves el paquete `SYN` saliendo por `port1` y nunca ves tráfico posterior de datos, revisa `diagnose sys session list` buscando la bandera **`npu`** antes de culpar al ISP; el tráfico de datos probablemente sí fluye pero está descargado en el chip ASIC.
4. **Confundir `diagnose sys session clear` con limpiar un filtro:** Siempre ejecuta `diagnose sys session filter` para confirmar que tu filtro (`src`, `dst`, `dport`) está aplicado antes de lanzar `clear`, o cerrarás todas las llamadas, RDP y túneles de la empresa.
5. **Ignorar errores físicos CRC / Drop en interfaces (`diagnose netlink interface list`):** Antes de culpar a políticas complejas, verifica `rx_errors`, `tx_errors` y `rx_dropped` en la interfaz física para descartar cables SFP dañados, negociación *half-duplex* o MTU fragmentada en túneles IPsec/PPPoE.

---

## Checklist de Dominio y Verificación Rápida

- [ ] Ante cualquier incidente de conectividad, aplicas el orden: `sniffer` (¿llega y sale?) → `debug flow` (¿qué decidió el kernel?) → `sys session` (¿estado, NAT y offload?) → `performance/conserve` (¿recursos?).
- [ ] Sabes usar verbosidad `4` en `diagnose sniffer packet` para ver interfaz/dirección y verbosidad `6` para exportar a Wireshark.
- [ ] Filtras siempre `debug flow` y `sys session` por IP/puerto antes de iniciar trazas o limpiar sesiones.
- [ ] Identificas en la salida de `debug flow` errores de **RPF**, **Implicit Deny (`policy 0`)**, **VIP/DNAT** y **SNAT**.
- [ ] Monitoreas `diagnose hardware sysinfo conserve` y `diagnose sys top` para detectar saturación de un núcleo en `wad` o `ipsengine` antes de llegar al umbral crítico del 88 %.
- [ ] Siempre ejecutas `diagnose debug flow trace stop`, `diagnose debug disable` y `diagnose debug reset` al concluir.
