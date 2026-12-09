---
title: "pfSense NGFW (FreeBSD PF): Reglas Stateful, NAT, Snort IDS y OpenVPN"
order: 10
duration: 40
objectives:
  - "Desplegar pfSense CE en entornos virtualizados GNS3 asignando interfaces WAN/LAN y DHCP/NAT automático."
  - "Aplicar reglas de firewall stateful basadas en Alias y evaluar el orden Top-Down de FreeBSD Packet Filter (`pf`)."
  - "Integrar túneles OpenVPN SSL/TLS y paquetes IDS/IPS Snort/Suricata en el perímetro Open Source."
examTopics: ["pfSense", "OpenVPN", "FreeBSD-PF"]
lab: "sec-30-pfsense-ngfw-y-openvpn"
quiz:
  - q: "¿Sobre qué motor de firewall del kernel está construido pfSense?"
    options:
      - "FreeBSD Packet Filter (`pf`)"
      - "Netfilter iptables de Linux"
      - "Windows Filtering Platform"
      - "Cisco LINA"
    answer: 0
    explain: "pfSense utiliza FreeBSD y el motor `pf` (Packet Filter) con tablas de estado de alta eficiencia."
  - q: "En pfSense, ¿en qué orden se evalúan las reglas configuradas en una interfaz como LAN o WAN?"
    options:
      - "Primero Floating Rules (Quick), luego reglas de la interfaz de arriba hacia abajo hasta la primera coincidencia (First Match)"
      - "De abajo hacia arriba"
      - "Por tamaño de IP alfabético"
      - "Únicamente la última regla aplica"
    answer: 0
    explain: "pfSense usa estrategia First Match Top-Down por interfaz (excepto Floating rules sin marcar Quick)."
  - q: "¿Qué mecanismo integrado permite agrupar múltiples IPs, redes o puertos en pfSense para mantener reglas limpias y auditables?"
    options:
      - "Firewall Aliases"
      - "Static ARP entries únicamente"
      - "VTP Pruning"
      - "NAT Reflection"
    answer: 0
    explain: "Los Aliases en pfSense (equivalente a `object-group` en Cisco) simplifican reglas multi-host y listas de puertos."
  - q: "¿Cuál es la interfaz/puerto UDP por defecto empleado por OpenVPN en pfSense?"
    options:
      - "UDP 1194"
      - "TCP 1723"
      - "UDP 5246"
      - "TCP 3389"
    answer: 0
    explain: "OpenVPN opera tradicionalmente sobre UDP 1194 para evitar el problema TCP-over-TCP."
---
## Para qué sirve este tema

Los mismos principios de arquitectura perimetral que rigen soluciones comerciales como Cisco FTD o FortiGate pueden implementarse sobre software abierto auditado y sin costes de licencia por núcleo o túnel. **pfSense CE (Community Edition)**, construido sobre **FreeBSD** y el motor **Packet Filter (`pf`)**, ofrece firewall stateful de alto rendimiento, enrutamiento avanzado, NAT granular, VPN **OpenVPN SSL/TLS** e integración nativa con motores **IDS/IPS Snort y Suricata**. Dominar su operación tanto en WebUI como en shell FreeBSD te da autonomía completa en laboratorios, pymes y nodos bastión.

## Arquitectura de FreeBSD Packet Filter (`pf`) y orden de evaluación

A diferencia de Linux Netfilter (`iptables`/`nftables`), pfSense compila todas las reglas definidas en la interfaz gráfica hacia el archivo `/tmp/rules.debug` y las carga directamente en el kernel FreeBSD con **`pfctl`**. El orden de evaluación sigue reglas estrictas:

| Tipo de regla / fase | Orden de evaluación | Comportamiento clave |
| :--- | :--- | :--- |
| **Floating Rules (`Quick` marcado)** | 1.º (prioridad máxima global) | Se evalúan antes que cualquier interfaz; si coinciden, detienen el recorrido (`First Match`) |
| **Interface Rules (`WAN`, `LAN`, `OPT1`)** | 2.º (evaluación Top-Down) | Se procesan de arriba hacia abajo en la interfaz **de entrada**; la primera coincidencia aplica y crea estado |
| **Floating Rules (sin `Quick`)** | 3.º (last-match) | Solo aplican si ninguna regla posterior más específica coincide |
| **Implicit Default Deny** | Último (invisible en WebUI) | Todo paquete no permitido explícitamente es bloqueado por defecto al final de la cadena |

Un concepto esencial en `pf` es que las políticas de firewall se aplican en **dirección de entrada (ingress)** sobre la interfaz donde llega el primer paquete de la conexión. Por ejemplo, para permitir que la subred LAN navegue por HTTPS, la regla se crea en la pestaña **LAN** (origen `LAN net`, destino `any`, puerto `443`), no en la pestaña WAN; el retorno queda automáticamente autorizado por la tabla de estados (`keep state`).

## Consola de diagnóstico, `pfctl` y hardening del perímetro

Tras desplegar pfSense en GNS3 (`vtnet0` = `WAN`, `vtnet1` = `LAN`, `vtnet2` = `OPT1/DMZ`), la consola serial (Opción 8 para entrar en **Shell FreeBSD**) permite verificar reglas compiladas, sesiones vivas y tráfico en cada adaptador sin depender del navegador:

```bash
# 1. Mostrar reglas activas compiladas en el motor pf
pfctl -sr | head -n 25

# 2. Consultar la tabla de estados stateful y traducciones NAT activas
pfctl -ss | grep 10.10.10
pfctl -sn

# 3. Capturar paquetes en vivo sobre la interfaz WAN o túnel OpenVPN
tcpdump -ni vtnet0 not port 22
tcpdump -ni ovpns1 icmp

# 4. Verificar si el filtro pf está bloqueando paquetes y ver la regla causante
tcpdump -ni pflog0 -e -ttt
```

La interfaz virtual **`pflog0`** es una herramienta de diagnóstico insustituible en FreeBSD: muestra en tiempo real qué regla exacta (número de regla e interfaz) descartó un paquete en tránsito.

Para endurecer un pfSense de fábrica antes de pasarlo a producción:
- **Reemplaza `Default allow LAN to any`:** sustitúyelo por reglas de mínimo privilegio apoyadas en **Firewall Aliases** (equivalentes a `object-group` en Cisco) para agrupar servidores DNS, puertos web (`80, 443`) y redes internas.
- **Protege la interfaz WAN:** mantén habilitadas las opciones `Block private networks and loopback addresses` y `Block bogon networks` (implementación directa de BCP 38 en el perímetro), y evita exponer la WebUI (TCP 443) hacia Internet salvo mediante VPN.
- **Configura Outbound NAT explícito:** en entornos con múltiples subredes o túneles, utiliza modo **Hybrid Outbound NAT** para controlar exactamente qué segmentos salen traducidos a la IP WAN y cuáles viajan sin NAT hacia túneles VPN.

## Integración de Snort IDS/IPS y OpenVPN SSL/TLS

pfSense extiende sus capacidades L3/L4 a inspección profunda y acceso remoto cifrado mediante paquetes oficiales:

- **Snort / Suricata IDS/IPS:** se instala desde `System > Package Manager`, se habilita sobre la interfaz interna (`LAN` o `OPT1`, para ver IPs privadas reales antes del NAT de salida) y se cargan reglas Emerging Threats o Snort VRT. En modo inicial **IDS** solo registra alertas en `Services > Snort > Alerts`; una vez depurados falsos positivos, activar **Block Offenders** convierte el sensor en **IPS** insertando dinámicamente las IPs atacantes en la tabla `<snort2c>` de `pf` durante el tiempo configurado.
- **OpenVPN Remote Access y Site-to-Site:** opera por defecto sobre **UDP 1194** (evitando la degradación de rendimiento TCP-over-TCP) utilizando autenticación mutua con certificados emitidos por la **CA integrada** en `System > Cert Manager` más una clave **TLS Authentication (`tls-auth` / `tls-crypt`)** que protege el handshake frente a escaneos y DoS. Al crear la interfaz del servidor OpenVPN se genera automáticamente una pestaña **OpenVPN** en Firewall Rules donde debe permitirse el tráfico de los clientes VPN hacia la LAN o DMZ, además de abrir UDP 1194 en la pestaña **WAN**.

## Errores comunes

- **Crear reglas de salida en la pestaña WAN para tráfico originado en la LAN:** en `pfSense`, el filtrado es *ingress*; la regla debe ir en la pestaña `LAN` o `OPT1`.
- **Olvidar la regla en la pestaña `OpenVPN` tras abrir UDP 1194 en WAN:** el cliente conecta el túnel pero no alcanza la LAN hasta añadir una regla `Pass` en `OpenVPN`.
- **Activar `Block Offenders` en Snort sin periodo de ajuste:** falsos positivos pueden autobloquear el gateway o servidores críticos si faltan Pass Lists.
- **Mantener `Block private networks` en la WAN detrás de un NAT de laboratorio:** bloqueará el tráfico entrante hacia `192.168.x.x` o `10.x.x.x` en pruebas.

## Checklist antes de avanzar

- [ ] Explicar el orden de evaluación entre Floating Rules (`Quick`), reglas de interfaz (`First Match`) y `pf`.
- [ ] Inspeccionar reglas, estados y paquetes descartados mediante `pfctl -sr`, `pfctl -ss` y `tcpdump -ni pflog0`.
- [ ] Reemplazar la regla permisiva por defecto de LAN usando **Firewall Aliases** y reglas granulares.
- [ ] Desplegar OpenVPN sobre UDP 1194 con certificados X.509/TLS-Auth y validar reglas tanto en `WAN` como en `OpenVPN`.
