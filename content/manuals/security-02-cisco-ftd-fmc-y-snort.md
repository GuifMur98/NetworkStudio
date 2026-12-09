---
title: "Ciberseguridad 02 · Cisco Secure Firewall (FTD + FMC) y Motor NGIPS Snort 3"
order: 38
category: "Ciberseguridad"
description: "Manual técnico avanzado de Cisco Secure Firewall: arquitectura dual ASA LINA + Snort 3 en FTD, gestión centralizada con FMC, Access Control Policies, Intrusion Policies, SSL Decryption, AMP/Malware Defense y análisis CLI en tiempo real."
readTimeMinutes: 45
---

# Ciberseguridad 02 · Cisco Secure Firewall (FTD + FMC) y Motor NGIPS Snort 3

## 1. Introducción técnica y propósito operativo en entornos reales

Los firewalls tradicionales de inspección de estado (*Stateful Firewalls* como Cisco ASA clásico o IOS ZPF) operan con excelencia en las capas 3 y 4 del modelo OSI: validan direcciones IP, puertos TCP/UDP y secuencias de estado de sesión. Sin embargo, el tráfico corporativo moderno encapsula aplicaciones críticas, amenazas persistentes avanzadas (APT), canales de comando y control (C2) y transferencias de malware casi exclusivamente sobre puertos estándar permitidos como `443/tcp` (HTTPS/TLS) y `53/udp` (DNS). Un firewall que solo mira puertos permite ciegamente el paso de ransomware, inyecciones SQL o exfiltración de datos dentro de sesiones HTTP/TLS aparentemente legítimas.

Para cerrar esta brecha nació **Cisco Secure Firewall Threat Defense (FTD)**, anteriormente conocido como Firepower Threat Defense. FTD unifica en una sola imagen de software dos motores históricamente separados: la robustez de conmutación de paquetes, NAT, VPN IPsec/AnyConnect y enrutamiento del motor **ASA (LINA)** junto con la inspección profunda de paquetes (DPI), visibilidad de aplicaciones (AVC), filtrado de URLs, análisis de malware (**Secure Malware Analytics / AMP**) y el motor de prevención de intrusiones de nueva generación (**NGIPS Snort 3**). Todo ello orquestado de forma centralizada desde **Cisco Secure Firewall Management Center (FMC)** para garantizar gobernanza uniforme, correlación de eventos y respuesta automatizada en datacenters, campus y sucursales.

---

## 2. Arquitectura interna de FTD + FMC y flujo del paquete

![Arquitectura Cisco Secure Firewall (FTD + FMC) y Motor Snort IPS](/illustrations/manuals/security-02-cisco-ftd-fmc-y-snort.svg)

Comprender la arquitectura interna de Cisco Secure Firewall resulta indispensable tanto para diseñar políticas sin cuellos de botella como para depurar tráfico bloqueado en producción. A diferencia de un equipo donde todo corre en un único proceso monolítico, un sensor FTD se divide en tres planos claramente diferenciados:

1. **Plano de Datos Rápido — Motor LINA (ASA Engine):** Recibe la trama desde las tarjetas de red físicas o interfaces virtuales (mediante **DPDK** en appliances modernos para evitar interrupciones de kernel por paquete). LINA ejecuta la búsqueda de rutas (RIB/FIB), la traducción de direcciones (**NAT**), la terminación de túneles **VPN IPsec/SSL** y el chequeo inicial contra la tabla de conexiones existentes (`xlate` y `conn`).
2. **Plano de Inspección Profunda — Motor Snort 3 (NGIPS / DPI):** Cuando LINA determina que una conexión requiere inspección de capa 7 según la *Access Control Policy (ACP)*, envía copias de los paquetes (vía memoria compartida **DAQ**, *Data Acquisition Library*) al motor **Snort 3**. Snort 3 utiliza una arquitectura **multihilo con tablas de configuración compartidas** —a diferencia de Snort 2 que era monohilo por instancia—, reduciendo drásticamente el consumo de RAM y escalando linealmente con múltiples núcleos de CPU. Aquí actúan el descifrado TLS (**SSL Policy**), la identificación de aplicaciones (**OpenAppID / AVC**), el reputado de URLs, la extracción de archivos para cálculo SHA-256 (**File & Malware Policy**) y las firmas de intrusión (**Snort Rules**).
3. **Plano de Gestión Centralizada — FMC (Firewall Management Center):** Reside en un appliance dedicado o máquina virtual separada. Los sensores FTD establecen un túnel cifrado propietario denominado **sftunnel** (`8305/tcp`) hacia el FMC. A través de `sftunnel`, el FMC empuja compilaciones de políticas ACP, actualizaciones de bases de datos de vulnerabilidades (**VDB**), paquetes de reglas **SRU** (*Snort Rule Updates*) e inteligencia de amenazas **Cisco Talos**; en sentido inverso, los sensores envían millones de eventos de conexión, alertas IPS y telemetría de archivos hacia la base de datos de eventos del FMC.

---

## 3. Deep-dive técnico: orden de evaluación del paquete y descifrado TLS

Cuando un primer paquete SYN o una trama de datos entra en la interfaz `outside` o `inside` de un sensor FTD, el motor **LINA** y **Snort 3** siguen una secuencia estricta y determinista. Si un administrador desconoce este orden, suele crear reglas en la ACP que nunca hacen *match* porque el tráfico ya fue descartado o desviado en una fase previa:

1. **Decodificación e Ingress Interface / Zone Check:** El paquete entra por una interfaz física o `EtherChannel` asignada a una *Security Zone* y a un *Virtual Router* (VRF).
2. **Prefilter Policy (L3/L4 Fastpath o Tunnel Inspection):** Antes de involucrar a Snort, la *Prefilter Policy* evalúa tráfico de alto volumen o encapsulado (GRE, IP-in-IP, Teredo, IPsec). Las reglas `Fastpath` omiten por completo la inspección de Snort y la ACP para flujos de backup o replicación de almacenamiento de confianza, liberando CPU; las reglas `Analyze` permiten abrir túneles internos para inspeccionar su contenido; las reglas `Block` descartan tráfico malicioso en el plano LINA con mínima latencia.
3. **Tabla de Sesiones LINA y UN-NAT / NAT:** Se consulta la tabla de sesiones activas. Si el paquete pertenece a una conexión nueva, LINA evalúa el **NAT** de origen/destino para conocer la IP real post-traducción y determinar la interfaz y zona de salida mediante la tabla de enrutamiento.
4. **Security Intelligence (SI — Listas Negras Talos):** Antes de evaluar la ACP completa, Snort verifica si la IP origen/destino, la URL o la consulta DNS coinciden con feeds de reputación de **Cisco Talos** (botnets, nodos Tor, phishing activo) o listas personalizadas del SOC. Si hay coincidencia y la acción es `Block`, la conexión muere inmediatamente sin gastar ciclos de reglas L7.
5. **SSL / TLS Decryption Policy:** Si el tráfico usa TLS (HTTPS, SMTPS, IMAPS), FTD evalúa la *SSL Policy*:
   - **Decrypt - Resign:** Para tráfico saliente de usuarios hacia Internet. El firewall actúa como proxy TLS (*Man-in-the-Middle* autorizado) interceptando el `ClientHello`, validando el certificado del servidor externo y firmando dinámicamente un certificado espejo usando una **CA interna** instalada en los equipos corporativos.
   - **Decrypt - Known Key:** Para tráfico entrante hacia servidores propios publicados en DMZ. El FTD posee la clave privada y el certificado del servidor real, descifrando pasivamente la sesión sin romper la cadena de confianza del cliente externo.
   - **Do Not Decrypt:** Imprescindible para categorías reguladas (banca, salud) o aplicaciones con *Certificate Pinning* (ej. actualizaciones de sistema operativo, ciertas apps móviles) que fallarían ante un proxy TLS.
6. **Access Control Policy (ACP) — Reglas L3 a L7:** Se evalúan secuencialmente de arriba hacia abajo hasta el primer acierto (*First Match*). Cada regla puede combinar Zonas, Redes, Puertos, Usuarios (integración **ISE pxGrid / Active Directory**), Aplicaciones (AVC) y URLs. Si la regla tiene acción **Allow**, puede asociar una **Intrusion Policy** y una **File Policy** para inspección continua durante toda la vida de la conexión.
7. **Veredicto hacia LINA (DAQ Verdict):** Snort devuelve a LINA el veredicto (`Allow`, `Trust`, `Block`, `Reset`, `Replace`). Si es `Block`, LINA marca el flujo como bloqueado en su tabla de estado para descartar el resto de paquetes al instante.

---

## 4. Tablas de referencia comparativa para arquitectura y operación

### Tabla 1: Comparativa de modos de despliegue y funcionalidades FTD vs ASA clásico

| Criterio Técnico | Cisco ASA 9.x (Clásico) | Cisco FTD (Gestionado por FDM Local) | Cisco FTD + FMC (Arquitectura Enterprise) |
| :--- | :--- | :--- | :--- |
| **Motor de Inspección** | LINA (*Stateful L3/L4* + ALG básicos) | LINA + Snort 3 (NGIPS, AVC, URL) | LINA + Snort 3 + correlación completa multi-sensor |
| **Gestión y Escala** | CLI / ASDM por equipo individual | Interfaz web local FDM (1 sensor) | **FMC centralizado** (decenas/cientos de sensores, HA, Clustering) |
| **Visibilidad de Aplicación (L7)** | Nula (basado en puertos TCP/UDP) | OpenAppID (~4,000+ aplicaciones) | OpenAppID + grafos de red, descubrimiento de hosts y SO pasivo |
| **Malware & Sandboxing** | No nativo (requería módulo FirePOWER aparte) | Integrado (AMP SHA-256 + Threat Grid) | Integrado con **retrospective alerting** (avisa si un archivo limpio ayer hoy es malware) |
| **Snort 3 vs Snort 2** | No aplica | Snort 3 nativo en versiones 7.0+ | Snort 3 multihilo con mejoras de rendimiento TLS y HTTP/2-HTTP/3 |

### Tabla 2: Políticas base de intrusión de Cisco Talos y uso recomendado en producción

| Política Base Snort (Base Policy) | Nivel de Restricción | Cobertura de Firmas Habilitadas | Escenario Recomendado |
| :--- | :--- | :--- | :--- |
| **Connectivity over Security** | Bajo (~3,000–4,000 reglas críticas) | Solo vulnerabilidades críticas de altísima confianza y cero falsos positivos | Despliegue inicial en producción sensible a latencia mientras se afina (*tuning*) el entorno |
| **Balanced Security and Connectivity** | Medio (Recomendado por defecto Cisco) | Equilibrio óptimo entre cobertura de CVEs recientes, malware y rendimiento | Estándar corporativo para perímetros generales, sucursales y tráfico de usuarios |
| **Security over Connectivity** | Alto (Reglas estrictas L7 y anomalías) | Amplia detección incluyendo protocolos heredados, políticas y tráfico sospechoso | Zonas de alto riesgo, DMZ crítica o segmentos con servidores expuestos sin parchear |
| **Maximum Detection** | Muy Alto (Máxima sensibilidad) | Casi todo el catálogo Talos activo; mayor consumo CPU y falsos positivos | Auditorías forenses temporales, laboratorios de análisis o entornos clasificados |
| **No Rules Active** | Ninguno (Solo preprocesadores) | Ninguna firma activa; útil solo para deshabilitar IPS en reglas específicas | Tráfico interno confiable tras validación estricta en capas previas |

---

## 5. Inspección CLI dual en FTD (LINA + Snort) y análisis de diagnóstico

Aunque toda la configuración de políticas se realiza desde la interfaz web o API REST del **FMC**, el troubleshooting avanzado en tiempo real se ejecuta vía SSH directamente sobre la consola del sensor FTD. El sensor ofrece dos contextos distintos: el shell principal **CLISH** (`>`), donde viven los comandos operativos de FTD/Snort, y el modo diagnóstico de LINA (`system support diagnostic-cli`), idéntico a Cisco ASA.

### 5.1 Verificación del estado de gestión, registro FMC y motor Snort 3

```cisco
! === En CLISH de Cisco FTD (prompt: >) ===
> show version
> show managers
> show network
> show snort statistics
> system support diagnostic-cli
```

**Salida de verificación de `show managers` y `show snort statistics`:**
```text
Host                      : fmc01.corp.local
Registration              : Completed
Management IP             : 10.250.10.20
Tunnel Status             : Connected (sftunnel port 8305)

Snort Engine              : Snort 3 (Multi-instance / Multi-threaded)
Memory Usage              : 42.3%
Total Packets Processed   : 184,920,411
Dropped by Snort          : 14,322 (0.007%)
```

Si `Tunnel Status` muestra `Disconnected` o `Pending`, ninguna política desplegada desde FMC llegará al sensor; se debe verificar conectividad al puerto `8305/tcp`, sincronización NTP exacta (certificados `sftunnel` fallan si hay desfase horario) y MTU en enlaces WAN.

### 5.2 Simulación de flujo de paquetes con `packet-tracer` en FTD

El comando más valioso para responder en segundos *"¿por qué el firewall bloquea este tráfico o qué regla ACP/NAT aplica?"* es `packet-tracer` dentro del CLI de diagnóstico LINA. A diferencia de ASA clásico, en FTD `packet-tracer` atraviesa también las fases simuladas de **Snort (NGIPS / ACP / Security Intelligence)**:

```cisco
! Entrar al modo diagnóstico LINA desde CLISH
> system support diagnostic-cli
Attaching to Diagnostic CLI ... Press 'Ctrl+a then d' to detach.

FTD-EDGE# packet-tracer input INSIDE tcp 10.10.20.55 54321 8.8.8.8 443 detailed
```

**Salida comentada de `packet-tracer` (resumen de fases clave):**
```text
Phase: 1
Type: CAPTURE
Result: ALLOW
...
Phase: 3
Type: ACCESS-LIST
Subtype: Security Intelligence
Result: ALLOW
...
Phase: 5
Type: NAT
Subtype: per-session
Result: ALLOW
Config: nat (INSIDE,OUTSIDE) after-auto source dynamic obj-LAN-10 interface
...
Phase: 8
Type: SNORT
Subtype: AppID / Access Control Policy
Result: ALLOW
Config:
  Access Control Rule: Allow-Corp-HTTPS-Web
  Intrusion Policy: Balanced-Security-2025
  File Policy: Block-Malware-and-PE
  Snort Verdict: (pass-packet) allow this packet
...
Result:
input-interface: INSIDE
input-status: up
output-interface: OUTSIDE
Action: allow
```

### 5.3 Captura simultánea en LINA y trazado en tiempo real con `firewall-engine-debug`

Cuando una aplicación falla intermitentemente en producción y `packet-tracer` no basta porque influyen cabeceras HTTP reales o certificados TLS, se combina una captura en LINA (`capture`) con el depurador en vivo del motor Snort (`system support firewall-engine-debug`):

```cisco
! === En CLISH: activar depuración del motor Snort filtrada por IP para no saturar consola ===
> system support firewall-engine-debug
Please specify an IP protocol: tcp
Please specify a client IP address: 10.10.20.55
Please specify a client port:
Please specify a server IP address: 198.51.100.40
Please specify a server port: 443
Monitoring firewall engine debug messages...

! === Salida típica en tiempo real cuando Snort aplica regla y veredicto ===
10.10.20.55-52104 -> 198.51.100.40-443 6 AS 1 I 2 Starting AC policy evaluation
10.10.20.55-52104 -> 198.51.100.40-443 6 AS 1 I 2 SSL Policy: Decrypt - Resign matched
10.10.20.55-52104 -> 198.51.100.40-443 6 AS 1 I 2 AppID: SSL/TLS -> HTTPS -> Dropbox
10.10.20.55-52104 -> 198.51.100.40-443 6 AS 1 I 2 AC Rule: Block-Shadow-IT-Storage (Action: Block-with-reset)
10.10.20.55-52104 -> 198.51.100.40-443 6 AS 1 I 2 Verdict: BLACKLIST / RESET
```

Observa la riqueza diagnóstica: en cinco líneas queda claro que la conexión fue descifrada por la *SSL Policy*, que el motor OpenAppID identificó primero TLS, luego HTTPS y finalmente la firma de aplicación **Dropbox**, haciendo *match* en la regla de bloqueo corporativo `Block-Shadow-IT-Storage`.

Para capturar paquetes crudos en PCAP y analizarlos posteriormente en Wireshark o desde FMC:

```cisco
FTD-EDGE# capture CAP-OUTSIDE interface OUTSIDE match tcp host 10.10.20.55 host 198.51.100.40 eq 443
FTD-EDGE# show capture CAP-OUTSIDE
FTD-EDGE# copy /pcap capture:CAP-OUTSIDE tftp://10.250.10.50/incidente_dropbox.pcap
! Siempre limpiar capturas al finalizar para liberar memoria DMA
FTD-EDGE# no capture CAP-OUTSIDE
```

---

## 6. Escenario práctico resuelto: despliegue de política cero-confianza y respuesta a malware

**Situación:** Una entidad sanitaria protege su subred de usuarios (`10.20.0.0/16`, zona `INSIDE`) y su red de servidores clínicos (`172.16.10.0/24`, zona `DMZ-CLINICA`) mediante una pareja HA Active/Standby de **Cisco FTD 2130** gestionados desde un **FMCv**. Durante una auditoría se detecta que, pese a tener un firewall perimetral, los equipos internos acceden sin visibilidad TLS a descargas externas y no existe bloqueo proactivo de ejecutables sospechosos ni análisis de movimiento lateral hacia la DMZ.

**Diseño e implementación paso a paso:**

1. **Prefilter Policy de rendimiento:** Se configura una regla `Fastpath` exclusivamente para el tráfico de replicación NAS entre `172.16.10.50` y el sitio DR vía enlace dedicado (`IPsec`), evitando que terabytes de backups pasen por Snort 3 y saturen la CPU de inspección.
2. **Activación de Security Intelligence (SI):** En la pestaña de la ACP se habilitan las categorías Talos `Malware`, `Command_and_Control` y `Phishing` tanto para IP como para **DNS Sinkholing** (`Action: Sinkhole` apuntando a un servidor interno de análisis `172.16.10.99`), permitiendo identificar de inmediato qué host interno intenta resolver dominios maliciosos.
3. **Política de Descifrado TLS (`SSL Policy`):** Se importa el certificado y clave de una Sub-CA emitida por la PKI corporativa para `Decrypt - Resign`. Se crean reglas de excepción `Do Not Decrypt` en la parte superior para las categorías URL `Health and Medicine`, `Financial` y dominios de actualización de Microsoft/Apple (evitando romper *Certificate Pinning* y cumpliendo privacidad sanitaria). Para el resto del tráfico saliente hacia Internet se activa `Decrypt - Resign`.
4. **Access Control Policy + Intrusion + Malware & File Policy:**
   - Regla 1: `INSIDE` → `OUTSIDE`, Categoría `Anonymizers / Tor / Shadow-IT`, Acción **`Block with Reset`**.
   - Regla 2: `INSIDE` → `DMZ-CLINICA`, solo aplicaciones `HL7`, `HTTPS` y `SSH` hacia hosts autorizados, con **Intrusion Policy** en modo *Security over Connectivity* (Inline, *Drop when Inline* activo) para frenar exploits de movimiento lateral.
   - Regla 3: `INSIDE` → `OUTSIDE`, tráfico web general `HTTP/HTTPS`, asociando *Balanced Security and Connectivity* y una **File Policy** que ejecuta `Malware Cloud Lookup` + `Block Malware` para ejecutables (`MSEXE`, `PDF`, `DOCX`, scripts PowerShell/ZIP).
5. **Verificación y Tuning post-despliegue:** Se ejecuta el despliegue desde FMC (`Deploy`) y se monitoriza `FMC > Analysis > Intrusion > Events` durante 48 horas. Se detecta un falso positivo en una firma HTTP específica provocada por una cabecera propietaria del software de radiología; en lugar de deshabilitar todo el IPS, se crea una supresión quirúrgica (*Suppression*) únicamente para ese `GID:SID` limitada al IP de origen/destino del servidor de radiología.

---

## 7. Errores comunes y troubleshooting en producción

- **Dejar la Intrusion Policy en modo IDS (`Detection Only`) en lugar de IPS (`Drop when Inline`):** Es uno de los fallos más frecuentes tras una migración. El administrador ve miles de alertas rojas en FMC creyendo que el firewall bloquea los ataques, cuando en realidad los paquetes están pasando libremente porque la casilla *Drop when Inline* no fue habilitada dentro de la Intrusion Policy.
- **Activar `Decrypt - Resign` sin excluir *Certificate Pinning* ni distribuir la CA raíz:** Provoca que navegadores muestren advertencias de seguridad masivas y que aplicaciones como Microsoft Teams, Zoom, Office 365 o clientes Git/Python fallen al no confiar en el certificado emitido dinámicamente por FTD.
- **Usar `Network` o `Port` en *Prefilter Fastpath* por error para tráfico de usuarios:** Cualquier tráfico que haga *match* en `Fastpath` **se salta por completo la ACP, Security Intelligence, IPS y File Policy**. Nunca uses `Fastpath` salvo para túneles o flujos de infraestructura estrictamente verificados.
- **Reglas ACP demasiado amplias arriba o uso incorrecto de `Trust` vs `Allow`:** La acción `Trust` permite el paquete y **desactiva** la inspección de Snort (IPS/File/AVC) para esa sesión, a diferencia de `Allow`, que permite el flujo manteniéndolo bajo vigilancia de Snort.
- **Saturación de memoria/CPU en Snort 3 durante picos de descifrado TLS o backups:** Monitorizar periódicamente `show snort statistics` y `show processes cpu-usage` en LINA; si existen `Dropped by Snort` por cola llena, revisar *Fail-Open* (`Snort Fail Open` en interfaces inline) frente a requisitos de disponibilidad y ajustar exclusiones de tráfico cifrado de confianza.

---

## 8. Checklist de dominio y verificación rápida

- [ ] Diferencias claramente las responsabilidades del motor **LINA** (L3/L4, NAT, VPN, tabla de sesiones) frente a **Snort 3** (DPI, AppID, SSL, IPS, AMP) y **FMC** (`sftunnel` 8305/tcp).
- [ ] Dominas el orden exacto de evaluación: Prefilter → LINA NAT/Route → Security Intelligence → SSL Policy → ACP Rules → Intrusion/File Policy.
- [ ] Sabes distinguir cuándo aplicar **Allow** (inspección Snort activa), **Trust** (sin Snort) y **Fastpath** (sin LINA/Snort L7).
- [ ] Configuras correctamente **SSL Decryption** (`Decrypt - Resign` saliente vs `Decrypt - Known Key` DMZ) con excepciones regulatorias y de *pinning*.
- [ ] Ejecutas diagnóstico avanzado en CLI usando `show managers`, `show snort statistics`, `packet-tracer ... detailed`, `system support firewall-engine-debug` y `capture`.
- [ ] Realizas *tuning* de falsos positivos en Intrusion Policies mediante supresiones granulares por `GID:SID` sin apagar protecciones globales.
