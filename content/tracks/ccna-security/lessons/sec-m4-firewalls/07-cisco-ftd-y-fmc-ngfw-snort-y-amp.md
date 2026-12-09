---
title: "Cisco Secure Firewall (FTD + FMC): NGFW, Snort IPS y AMP"
order: 7
duration: 50
objectives:
  - "Explicar la arquitectura dual de Cisco Firepower Threat Defense (LINA + Snort) administrado por Firepower Management Center (FMC)."
  - "Configurar zonas de seguridad, interfaces Routed, Security Policies y reglas NAT en FTD/FMC."
  - "Comprender cómo las políticas Access Control, Intrusion (Snort) y File/Malware (AMP) operan en cadena."
examTopics: ["FTD", "FMC", "Snort-IPS", "AMP"]
lab: "sec-26-cisco-ftd-fmc-ngfw"
quiz:
  - q: "¿Qué dos motores trabajan coordinados dentro de un appliance Cisco Firepower Threat Defense (FTD)?"
    options:
      - "El motor LINA (plan de datos/NAT/VPN heredado de ASA) y el motor Snort (inspección profunda L7, IPS, AppID y URL filtering)"
      - "Solo iptables y nftables"
      - "OFP y BGP únicamente"
      - "VTP y CDP"
    answer: 0
    explain: "LINA maneja interfaces, ruteo, NAT y state-table rápido; Snort analiza los flujos reensamblados para IPS, aplicaciones y archivos."
  - q: "¿Qué puerto TCP cifrado comunica al sensor FTD con su consola Firepower Management Center (FMC) para registro (`configure manager add`) y despliegue de políticas?"
    options:
      - "TCP 8305 (túnel sftunnel TLS)"
      - "UDP 69"
      - "TCP 23"
      - "UDP 514"
    answer: 0
    explain: "El servicio `sftunnel` en TCP 8305 intercambia heartbeats, eventos de intrusión y paquetes de política entre FTD y FMC."
  - q: "En la línea de comandos FTD (clish), ¿qué comando registra un sensor hacia un FMC ubicado en `10.10.0.20` usando clave compartida `Cisco123`?"
    options:
      - "configure manager add 10.10.0.20 Cisco123"
      - "crypto isakmp policy 10"
      - "switchport mode trunk"
      - "ip route 0.0.0.0 0.0.0.0"
    answer: 0
    explain: "`configure manager add <FMC-IP> <reg-key>` inicia el emparejamiento desde el FTD hacia FMC."
  - q: "¿Qué distingue una regla NGFW con Intrusion Policy respecto a una ACL tradicional?"
    options:
      - "Además de IP/Puerto, identifica la aplicación L7, reputación Security Intelligence y ejecuta firmas Snort sobre el payload desencapsulado"
      - "Únicamente permite ICMP"
      - "Desactiva el handshake TCP"
      - "Ignora las interfaces de salida"
    answer: 0
    explain: "Los NGFW inspeccionan capa 7, identidad de usuario y firmas de exploits en tiempo real."
---
## Para qué sirve este tema

Un firewall stateful tradicional decide si un paquete pasa evaluando únicamente IPs de origen y destino, protocolo y puerto L4. Sin embargo, los atacantes modernos encapsulan túneles C2 sobre HTTPS (TCP 443), exfiltran datos mediante DNS o explotan vulnerabilidades de aplicaciones web sin cambiar de puerto. **Cisco Firepower Threat Defense (FTD)** administrado por **Firepower Management Center (FMC)** resuelve esta limitación combinando en un único NGFW el plano de datos ASA (**LINA**), inspección profunda **Snort IPS**, visibilidad de aplicaciones (**AVC**), filtrado URL y protección contra malware (**AMP**).

## Arquitectura dual interna: motor LINA y motor Snort

Comprender el recorrido interno de un paquete dentro de FTD es indispensable para hacer troubleshooting en producción:

| Componente | Función principal | Qué evalúa en el flujo | Comandos de diagnóstico (`clish` / expert) |
| :--- | :--- | :--- | :--- |
| **LINA Engine (ASA Data Plane)** | Interfaces físicas, ruteo, tabla de conexiones stateful, NAT y túneles VPN IPsec | Verifica si existe sesión previa, evalúa Prefilter Policy y aplica NAT/ruteo | `show conn`, `show xlate`, `show route`, `capture` |
| **DAQ (Data Acquisition)** | Puente de memoria compartida entre LINA y Snort | Copia y reensambla flujos TCP antes de entregarlos al inspector L7 | `system support trace` |
| **Snort Engine** | IPS basado en firmas, AppID (AVC), URL Filtering, Security Intelligence y File/AMP | Clasifica la aplicación real, compara firmas de exploits y calcula hashes SHA-256 de archivos | `show snort statistics`, `system support firewall-engine-debug` |

Cuando llega el primer paquete de una conexión, **LINA** comprueba NAT, tabla de enrutamiento y **Security Intelligence** (listas negras de reputación IP/DNS/URL). Si no se descarta de inmediato, entrega el flujo vía **DAQ** a **Snort**. En cuanto Snort identifica la aplicación (por ejemplo `SSH` o `TLS` hacia un dominio permitido) y confirma que no dispara ninguna firma de la **Intrusion Policy**, devuelve el veredicto `Allow` o `Trust` a LINA. Si el flujo coincide con **Fastpath (`Trust` / Prefilter)**, LINA acelera los paquetes restantes sin reenviarlos a Snort; si requiere inspección IPS continua, Snort sigue analizando el payload hasta cerrar la sesión.

## Cadena de políticas en FMC: ACP, Intrusion y File/Malware (AMP)

Aunque en despliegues pequeños existe **FDM (Firepower Device Manager)** embebido, el estándar empresarial centraliza sensores FTD desde **FMC (Firepower Management Center)** mediante el túnel TLS cifrado **`sftunnel` en TCP 8305**. Dentro de FMC las políticas se evalúan en orden jerárquico:

1. **Prefilter Policy:** decide qué tráfico encapsulado (GRE, IPsec, VXLAN) o de alto volumen se acelera (`Fastpath`) o bloquea antes de alcanzar Snort.
2. **Access Control Policy (ACP):** política Top-Down que filtra por **Security Zone**, Red, Puerto, **Application (AVC)**, **URL Category** y usuario (ISE/AD), adjuntando perfiles a cada regla `Allow`.
3. **Intrusion Policy (Snort):** evalúa firmas de exploits en tiempo real (`Balanced Security and Connectivity` o `Security Over Connectivity`) para alertar o bloquear (`Drop and Generate Events`).
4. **File & Malware Policy (AMP):** calcula el hash SHA-256 de archivos descargados por HTTP/SMTP/FTP/SMB contra la nube Talos y bloquea malware o ejecuta análisis en sandbox.

## Registro del sensor FTD en FMC y verificación por CLI (`clish`)

En la consola **FTD (`clish`)**, tras configurar la IP de gestión en `Management0/0`, el sensor inicia el emparejamiento contra FMC mediante una clave compartida:

```text
> configure network ipv4 manual 10.10.0.10 255.255.255.0 10.10.0.1
> configure network dns servers 10.10.0.50
> configure manager add 10.10.0.20 RegKeyLab2026
> show managers
Type                      : Manager
Host                      : 10.10.0.20
Registration              : Completed
```

En **FMC (`Devices > Device Management > Add Device`)** se añaden las interfaces Routed, se asignan zonas (`INSIDE`, `OUTSIDE`, `DMZ`), se define NAT y se pulsa **Deploy**. Para validar en vivo qué regla de la ACP procesa un flujo:

```text
> system support firewall-engine-debug
Please specify an IP protocol: tcp
Please specify a client IP address: 10.10.10.50
Please specify a server IP address: 172.16.20.10
Please specify a server port: 80
10.10.10.50-51422 -> 172.16.20.10-80 6 AS 1 I 0 New session
10.10.10.50-51422 -> 172.16.20.10-80 6 AS 1 I 0 match rule order 2, 'Allow_LAN_Web', action Allow
10.10.10.50-51422 -> 172.16.20.10-80 6 AS 1 I 0 Snort id 0, NAP id 1, IPS id 2, Verdict PASS
```

Si sospechas de bloqueo en LINA previo a Snort, `packet-tracer input INSIDE tcp 10.10.10.50 51422 172.16.20.10 80` simula el paquete fase a fase.

## Errores comunes

- **Olvidar abrir el puerto TCP 8305 (`sftunnel`) entre la red de gestión del FTD y el FMC:** el registro queda bloqueado en `Pending` y nunca se descargan las políticas ni los paquetes de firmas VDB/SRU.
- **No pulsar `Deploy` tras guardar cambios en la Access Control Policy o NAT del FMC:** guardar (`Save`) solo almacena la configuración en la base de datos del FMC; los cambios no llegan al sensor FTD hasta completar el despliegue.
- **Configurar una regla `Trust` en lugar de `Allow` esperando inspección Snort:** la acción `Trust` salta el motor Snort (sin IPS ni AMP), mientras que `Allow` permite adjuntar Intrusion Policy y File Policy.
- **Asumir que FTD usa sintaxis ASA directa en CLI para crear reglas:** aunque `clish` permite diagnóstico LINA (`show conn`, `packet-tracer`), todas las políticas de firewall, NAT y Snort en modo gestionado deben definirse desde **FMC** (o FDM).

## Checklist antes de avanzar

- [ ] Explicar el rol de LINA, DAQ y Snort dentro de la arquitectura de Cisco FTD.
- [ ] Registrar un sensor FTD contra FMC mediante `configure manager add` sobre TCP 8305 (`sftunnel`).
- [ ] Diferenciar las acciones `Trust`, `Allow`, `Block` y `Interactive Block` en una Access Control Policy.
- [ ] Diagnosticar tráfico en tiempo real usando `show managers`, `packet-tracer` y `system support firewall-engine-debug`.
