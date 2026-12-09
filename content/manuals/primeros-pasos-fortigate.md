---
title: "FortiGate 01 · Primeros Pasos con FortiGate (FortiOS 7.x)"
order: 10
category: "Fortinet FortiGate"
description: "Manual práctico para administradores de seguridad: interfaz gráfica y CLI de FortiOS 7.x, arquitectura de interfaces, enrutamiento estático, políticas de firewall y NAT."
readTimeMinutes: 45
---

# Manual Técnico: Primeros Pasos con Fortinet FortiGate (FortiOS 7.x)

Desplegar un firewall de próxima generación (**NGFW**) en el perímetro corporativo requiere comprender tanto la sintaxis administrativa de su sistema operativo como la arquitectura interna que decide si un paquete se procesa por software en CPU o se descarga a silicio especializado. En **FortiOS 7.x**, la velocidad de reenvío, la latencia de inspección TLS y la estabilidad bajo cargas de miles de sesiones concurrentes dependen directamente de cómo interactúan los ASIC de Fortinet con el motor de seguridad.

Este manual desarrolla los fundamentos oficiales de **Fortinet FCP / NSE 4**, cubriendo desde la mecánica interna del *Life of a Packet* hasta el aprovisionamiento inicial en CLI, diseño de interfaces VLAN 802.1Q y Zonas, enrutamiento estático con verificación RPF, primera política con NAT y diagnóstico avanzado mediante `sniffer` y `debug flow`.

---

## 1. Arquitectura FortiOS, Aceleración SPU y *Life of a Packet*

![Life of a Packet en FortiOS: Slow Path CPU frente a Fast Path acelerado por NPU](/illustrations/manuals/primeros-pasos-fortigate.svg)

A diferencia de firewalls puramente basados en software sobre procesadores x86 genéricos, los appliances físicos FortiGate combinan CPU de propósito general con ASIC propietarios denominados **SPU (*Security Processing Units*)**. Esta división arquitectónica permite descargar tareas repetitivas de red y criptografía fuera de la CPU principal:

| Componente Hardware SPU | Subsistema y Rol | Operaciones Descargadas |
| :--- | :--- | :--- |
| **Network Processor (NP6 / NP7)** | *Fast Path* de red y gestión de sesiones | Reenvío L3/L4, NAT (SNAT/DNAT), cifrado/descifrado IPsec VPN, DoS hardware y QoS sin intervención de CPU |
| **Content Processor (CP8 / CP9)** | Coprocesador criptográfico y de coincidencia de patrones | Aceleración de handshakes TLS/SSL Deep Inspection y escaneo rápido de firmas IPS y Antivirus |
| **System-on-a-Chip (SoC4 / SP)** | Integración monolítica de CPU ARM/x86 + NP + CP | Equipos de sucursal (*branch*) y perímetro compacto (series 40F a 100F) |

### Mecánica Interna: *Slow Path* vs *Fast Path*
1. **Primer paquete de una sesión (*Slow Path* — CPU):** Cuando llega el primer paquete `TCP SYN` o primer datagrama UDP de una nueva conexión, no existe entrada en la tabla de sesiones. El paquete sube obligatoriamente a la CPU del kernel Linux de FortiOS, donde atraviesa el chequeo **RPF** (*Reverse Path Forwarding*), la evaluación de **VIP (DNAT)**, el lookup de rutas **FIB**, la búsqueda *top-down* en `config firewall policy`, la traducción **SNAT** y el perfil de seguridad UTM. Si la política permite el tráfico, FortiOS crea la entrada en la tabla de sesiones y, si las características de la política son elegibles, instala la sesión en el chip **NP6/NP7**.
2. **Paquetes subsiguientes (*Fast Path* — NPU):** Todos los paquetes posteriores de esa misma sesión (incluyendo el flujo de retorno) coinciden directamente con la tabla hardware del Network Processor y se reenvían a velocidad de línea (*wire-speed*) con latencia de microsegundos sin consumir ciclos de CPU. (En máquinas virtuales **FortiGate-VM**, al no existir silicio físico SPU, las técnicas equivalentes de aceleración emplean *DPDK / vSPU* sobre NICs virtuales compatibles).

### Modos de Despliegue y Motores de Inspección
- **Modo NAT / Route (Predeterminado):** FortiGate actúa como router de capa 3 separando subredes distintas (LAN, DMZ, WAN) y ejecutando NAT o enrutamiento inter-VLAN.
- **Modo Transparente (Bridge L2):** Se inserta en línea dentro de un dominio de broadcast existente sin renumerar routers ni servidores, aplicando políticas firewall sobre tramas Ethernet puenteadas.
- **Inspección `flow-based` vs `proxy-based`:** En modo **`flow-based`** (predeterminado en FortiOS 7.x), el motor IPS/AV analiza los paquetes al vuelo conforme atraviesan el buffer con mínimo retardo; en modo **`proxy-based`**, FortiOS termina la conexión TCP/HTTP en memoria, reconstruye completamente el payload de aplicación (necesario para funciones avanzadas de reemplazo HTTP, caché o DLP profundo) y establece una segunda conexión hacia el servidor destino.

---

## 2. Acceso Inicial, Seguridad Administrativa y Árbol CLI de FortiOS

De fábrica, la interfaz `port1` (o `mgmt` / `internal1` según modelo) responde en **`192.168.1.99/24`** con usuario `admin` y contraseña vacía. En el primer inicio de sesión, FortiOS exige establecer una contraseña robusta antes de habilitar cualquier operación.

La CLI de FortiOS se organiza como un árbol jerárquico estricto:
- `config <sección>`: ingresa al nodo de configuración.
- `edit <id_o_nombre>`: crea o selecciona un objeto dentro de la tabla.
- `set <atributo> <valor>`: asigna o modifica parámetros.
- `next`: guarda el registro actual y vuelve un nivel arriba para editar otro objeto de la misma tabla.
- `end`: confirma los cambios en memoria/disco y sale del bloque `config`.

```fortigate
# Comandos de inspección de solo lectura (disponibles desde la raíz CLI)
get system status
get system performance status
show system interface
show full-configuration system global

# Hardening inicial: hostname, zona horaria, timeout administrativo e interfaces
config system global
    set hostname "FGT-PERIMETRO-01"
    set timezone 12
    set admintimeout 15
end

config system interface
    edit "port1"
        set alias "WAN_ISP1"
        set mode static
        set ip 203.0.113.2 255.255.255.252
        set allowaccess ping
        set role wan
    next
    edit "port2"
        set alias "LAN_ADMIN"
        set mode static
        set ip 192.168.10.1 255.255.255.0
        set allowaccess ping https ssh
        set role lan
    next
end
```

**Salida de verificación con `get system status`:**
```text
Version: FortiGate-VM64 v7.4.3,build2573,240201 (GA.F)
Hostname: FGT-PERIMETRO-01
Operation Mode: NAT
Current virtual domain: root
System time: Mon Dec  8 10:15:22 2026
```

> **Regla de endurecimiento perimetral:** Nunca habilites `http`, `https` o `ssh` en `set allowaccess` sobre la interfaz WAN (`port1`) sin restringir el acceso mediante `set trusthost1 <IP/máscara>` en las cuentas administrativas o usando interfaces de gestión dedicadas / VPN IPsec. Dejar únicamente `ping` permite comprobar alcance básico ICMP.

---

## 3. Subinterfaces VLAN 802.1Q, Zonas de Seguridad y Servidor DHCP

En redes segmentadas, el enlace troncal (*trunk*) hacia el switch de distribución transporta múltiples VLANs etiquetadas bajo IEEE 802.1Q. Las **Zonas de Seguridad** agrupan varias interfaces o VLANs con un nivel de confianza equivalente para simplificar las políticas de firewall sin duplicar reglas idénticas. Importante: una vez que una interfaz forma parte de una zona, **las políticas deben referenciar únicamente a la zona**, nunca a las interfaces miembros individuales; además, por defecto el tráfico intra-zona está bloqueado salvo que se deshabilite explícitamente `set intrazone deny` cambiándolo a `allow`.

```fortigate
# Subinterfaz VLAN 20 etiquetada sobre port2 para servidores internos
config system interface
    edit "VLAN20_SERVIDORES"
        set vdom "root"
        set ip 172.16.20.1 255.255.255.0
        set allowaccess ping
        set interface "port2"
        set vlanid 20
        set role lan
    next
end

# Agrupar port2 y VLAN20_SERVIDORES en una zona lógica
config system zone
    edit "ZONA_INTERNA"
        set intrazone deny
        set interface "port2" "VLAN20_SERVIDORES"
    next
end

# Servidor DHCP integrado sobre port2 para estaciones de trabajo
config system dhcp server
    edit 1
        set dns-service default
        set default-gateway 192.168.10.1
        set netmask 255.255.255.0
        set interface "port2"
        config ip-range
            edit 1
                set start-ip 192.168.10.100
                set end-ip 192.168.10.200
            next
        end
    next
end
```

---

## 4. Enrutamiento Estático, Chequeo RPF y Política Implícita

Todo paquete entrante se somete a **verificación RPF** (*Reverse Path Forwarding*) antes de evaluarse contra las políticas de seguridad. Si la tabla de rutas no contiene una ruta válida hacia la dirección IP origen del paquete a través de la misma interfaz por la que ingresó, FortiOS descarta el paquete inmediatamente como medida anti-spoofing. Si supera RPF y enrutamiento, recorre `config firewall policy` de arriba hacia abajo; si ninguna regla coincide, se ejecuta el **Implicit Deny** (regla `policyid=0`), descartando el tráfico silenciosamente.

```fortigate
# Ruta estática predeterminada hacia el gateway del proveedor ISP
config router static
    edit 1
        set dst 0.0.0.0 0.0.0.0
        set gateway 203.0.113.1
        set device "port1"
        set comment "Gateway principal ISP"
    next
end

# Verificar tabla de enrutamiento activa y probar conectividad desde la IP WAN
get router info routing-table all
execute ping-options source 203.0.113.2
execute ping 8.8.8.8
```

---

## 5. Objetos de Dirección y Primera Política de Salida con NAT

En FortiOS es una práctica arquitectónica obligatoria definir objetos reutilizables en `config firewall address` antes de redactar reglas. La primera regla de salida habilita **Source NAT (`set nat enable`)** utilizando la IP de la interfaz saliente (`port1`) para traducir el direccionamiento privado RFC 1918 hacia Internet y activa `set logtraffic all` para registrar todas las sesiones iniciadas con fines de auditoría y troubleshooting.

```fortigate
config firewall address
    edit "LAN_CORPORATIVA"
        set subnet 192.168.10.0 255.255.255.0
    next
end

config firewall policy
    edit 1
        set name "Salida_Internet_LAN"
        set srcintf "ZONA_INTERNA"
        set dstintf "port1"
        set action accept
        set srcaddr "LAN_CORPORATIVA"
        set dstaddr "all"
        set schedule "always"
        set service "HTTP" "HTTPS" "DNS"
        set logtraffic all
        set nat enable
    next
end
```

---

## 6. Escenario Práctico Resuelto y Diagnóstico con `sniffer` + `debug flow`

**Escenario:** Tras completar la configuración inicial, el host `192.168.10.100` recibe IP por DHCP y hace `ping 192.168.10.1`, pero no logra navegar ni recibir respuesta de `ping 8.8.8.8`.

**Procedimiento sistemático de diagnóstico en CLI:**
1. **Confirmar con el sniffer integrado** si los paquetes ICMP entran por `port2` y si salen traducidos por `port1`:
   ```fortigate
   diagnose sniffer packet any "host 8.8.8.8 and icmp" 4 0 l
   ```
   El nivel `4` muestra el nombre exacto de interfaz de entrada/salida (`port2 in` / `port1 out`); si ves `port2 in` pero nunca `port1 out`, el FortiGate descartó el paquete internamente.
2. **Trazar la decisión interna del kernel con `debug flow`:** Revela exactamente la ruta elegida, posibles fallos RPF o el `policy_id` que bloqueó la sesión (como `policy-0` del *Implicit Deny*):
   ```fortigate
   diagnose debug reset
   diagnose debug flow filter addr 192.168.10.100
   diagnose debug flow show function-name enable
   diagnose debug flow show iprope enable
   diagnose debug flow trace start 10
   diagnose debug enable
   ```
   **Ejemplo real de salida revelando bloqueo por falta de servicio ICMP en la política:**
   ```text
   id=20085 trace_id=14 func=print_pkt_detail line=5824 msg="vd-root:0 received a packet(proto=1, 192.168.10.100:1->8.8.8.8:2048) tun_id=0.0.0.0 from port2."
   id=20085 trace_id=14 func=init_ip_session_common line=6005 msg="allocate a new session-0001a4b2, tun_id=0.0.0.0"
   id=20085 trace_id=14 func=vf_ip_route_input_common line=2605 msg="find a route: flag=04000000 gw-203.0.113.1 via port1"
   id=20085 trace_id=14 func=fw_forward_handler line=749 msg="Denied by forward policy check (policy 0)"
   ```
   Observa cómo `debug flow` expone inmediatamente la causa raíz: encontró ruta hacia `203.0.113.1 via port1`, pero la política `1` solo incluía `"HTTP" "HTTPS" "DNS"`, por lo que el `ping` (ICMP, `proto=1`) cayó en **`policy 0` (Implicit Deny)**.
3. **Finalizar siempre la depuración** para liberar CPU:
   ```fortigate
   diagnose debug disable
   diagnose debug reset
   ```

### Referencia Rápida de Verbosidad en `diagnose sniffer packet`
| Nivel | Cabecera Ethernet MAC | Nombres de Interfaz (`in`/`out`) | Payload ASCII/Hex | Uso Recomendado NOC |
| :--- | :--- | :--- | :--- | :--- |
| **`1`** | No | No | No | Resumen muy ligero de cabeceras IP |
| **`2`** | No | No | Sí | Inspección rápida de payload en un puerto |
| **`3`** | **Sí** | No | Sí | Verificar direcciones MAC origen/destino sin interfaz |
| **`4`** | No | **Sí (`port2 in` / `port1 out`)** | No | **Estándar NOC** para validar ingreso/egreso |
| **`5`** | No | **Sí** | **Sí** | Ver interfaz exacta + contenido DNS/HTTP |
| **`6`** | **Sí** | **Sí** | **Sí** | Exportar a Wireshark mediante `fgt2eth.pl` |

---

## Errores Comunes y Troubleshooting en Producción

1. **Olvidar detener `diagnose debug enable` tras una incidencia:** Mantener trazas activas consume CPU innecesariamente y satura la consola. **Solución:** Ejecutar siempre `diagnose debug disable` y `diagnose debug reset` al concluir.
2. **Confundir `srcintf` al agrupar interfaces en una Zona:** Al crear `ZONA_INTERNA`, `port2` deja de estar disponible individualmente en el selector de políticas. **Solución:** Referenciar siempre el nombre de la Zona (`ZONA_INTERNA`) en `config firewall policy`.
3. **No crear ruta por defecto o usar `set nat disable` hacia Internet:** El paquete sale hacia el ISP con IP privada `192.168.10.x` y el proveedor lo descarta en su borde. **Solución:** Confirmar `0.0.0.0/0` en `get router info routing-table all` y `set nat enable` en la política hacia `WAN`.
4. **Exponer HTTPS/SSH administrativo en la interfaz WAN sin `trusthost`:** Deja la consola expuesta a fuerza bruta desde Internet. **Solución:** Limitar `allowaccess` en WAN únicamente a `ping` o restringir administradores con `trusthost`.

---

## Checklist de Dominio y Verificación Rápida

- [ ] Diferencias entre el *Slow Path* en CPU y el *Fast Path* acelerado por hardware NP6/NP7/SoC4.
- [ ] Navegas con fluidez en el árbol CLI de FortiOS (`config`, `edit`, `set`, `next`, `end`, `get`, `show`).
- [ ] Configuras interfaces WAN/LAN, subinterfaces VLAN 802.1Q, Zonas de Seguridad y servidores DHCP.
- [ ] Creas rutas estáticas, objetos de dirección y políticas de firewall con `nat enable` y registro `logtraffic all`.
- [ ] Diagnosticas tráfico caído con `diagnose sniffer packet` y `diagnose debug flow` identificando fallos RPF, rutas o `policy 0`.
