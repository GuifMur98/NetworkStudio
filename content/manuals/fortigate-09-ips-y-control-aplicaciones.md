---
title: "FortiGate 09 · IPS (Sistema de Prevención de Intrusiones) y Control de Aplicaciones"
order: 18
category: "Fortinet FortiGate"
description: "Detección de exploits y control granular L7 con FortiOS: sensores IPS, filtros por CVE/severidad, mitigación DoS Policies y Application Control de capa 7."
readTimeMinutes: 50
---

# Manual Técnico: IPS, DoS Policies y Control de Aplicaciones en FortiGate

Mientras las reglas tradicionales de firewall L3/L4 únicamente deciden si una dirección IP origen puede alcanzar una dirección IP destino sobre un puerto TCP/UDP determinado, el panorama real de amenazas explota vulnerabilidades dentro de protocolos perfectamente permitidos como **HTTP/HTTPS (80/443)**, **DNS (53)**, **SMB (445)** o **RDP (3389)**. De igual forma, cientos de herramientas de acceso remoto (AnyDesk, TeamViewer), redes P2P, túneles evasivos (Tor, Psiphon) y servicios de inteligencia artificial o almacenamiento personal encapsulan todo su tráfico sobre **TCP/443**, resultando indistinguibles para una regla de puerto convencional.

En **FortiOS 7.x**, la defensa profunda de Capa 7 descansa sobre tres mecanismos complementarios que operan sobre el motor unificado **`ipsengine`** y la aceleración hardware **SPU (Security Processing Unit — NP6/NP7 + CP8/CP9)**: las **DoS Policies** (defensa volumétrica temprana), los **Sensores IPS** (detección de exploits basada en firmas CVE, anomalías de protocolo y cuarentena automática) y **Application Control** (identificación y control L7 independiente del puerto).

---

## 1. Arquitectura Single-Pass de `ipsengine` sobre Co-Procesador CP9

![Motor IPS y Application Control L7 Single-Pass sobre co-procesador CP9](/illustrations/manuals/fortigate-09-ips-y-control-aplicaciones.svg)

Una de las mayores fortalezas arquitectónicas de FortiGate frente a firewalls heredados que encadenan demonios independientes consiste en la inspección **Single-Pass** dentro del motor **`ipsengine`**:

1. **Evaluación Temprana DoS (`NP6/NP7` + `DoS Policy`):** Antes incluso de evaluar la tabla de `firewall policy` y crear entradas en la tabla de sesiones del kernel, los paquetes entrantes en la interfaz pasan por las **IPv4/IPv6 DoS Policies**. Si un atacante lanza un `SYN Flood` o un barrido masivo de puertos (`tcp_port_scan`), el procesador de red (**NP**) o el firewall descarta el excedente en etapas tempranas evitando el agotamiento de memoria y CPU del plano de control.
2. **Enrutamiento hacia `ipsengine` (Single-Pass):** Cuando una sesión coincide con una `firewall policy` que tiene habilitado IPS, Application Control, o inspección Flow-Based, el paquete no es copiado múltiples veces entre procesos distintos. Un único proceso trabajador (`ipsengine` fijado a un núcleo CPU) ensambla los flujos TCP/UDP, normaliza el protocolo (deshace fragmentación IP, evade codificaciones HTTP duplicadas/Unicode) y descifra el túnel TLS si existe Deep Inspection.
3. **Aceleración Hardware por Co-Procesador CP9:** La parte más pesada del IPS —comparar simultáneamente el payload contra miles de expresiones regulares y patrones de firmas IPS + firmas de Application Control— se descarga al co-procesador criptográfico y de contenido **CP8 / CP9** mediante su motor de coincidencia de patrones (**Pattern Matching Engine**). De este modo, **IPS y Application Control comparten una sola pasada de inspección**, multiplicando el throughput y manteniendo la latencia en sub-milisegundos.
4. **Decisión de Acción y Descarga (*Offloading*):**
   - Si el flujo resulta inocuo y pertenece a una aplicación ya identificada como permitida (por ejemplo, una transferencia multimedia limpia), `ipsengine` puede marcar la sesión para descarga hardware (*offload* al procesador **NP**) tras completar la identificación L7 inicial, o continuar inspeccionándola si el sensor IPS exige análisis continuo del flujo.
   - Si detecta un exploit o aplicación prohibida, aplica de inmediato `drop`/`reset`, guarda evidencia forense de paquetes (`log-packet enable`) y puede aislar automáticamente la IP atacante en cuarentena temporal (`quarantine attacker`).

---

## 2. Diseño Profesional de Sensores IPS (Metodología FCP / NSE4)

Activar ciegamente las más de 10,000 firmas de la base de datos IPS de FortiGuard sobre todas las políticas es un error grave de arquitectura: multiplica el consumo de RAM de `ipsengine`, reduce la capacidad de sesiones concurrentes e introduce falsos positivos innecesarios (por ejemplo, evaluando firmas de impresoras HP o protocolos SCADA sobre un enlace donde solo existen servidores Linux Nginx).

### Principios de Diseño Granular de Sensores IPS
1. **Filtrado por Dirección / Ubicación (`location`):**
   - **`server`:** Para políticas entrantes (`WAN -> DMZ` o `WAN -> Servidores Internos`). Protege los servicios publicados contra exploits hacia Apache, Nginx, IIS, Exchange, SQL Server o SSH.
   - **`client`:** Para políticas salientes (`LAN -> WAN`). Protege navegadores, clientes PDF, Office y sistemas operativos de escritorio frente a respuestas maliciosas o *drive-by downloads*.
2. **Filtrado por Sistema Operativo y Protocolo (`os`, `protocol`):** Si la DMZ contiene únicamente contenedores Linux con Nginx y PostgreSQL, filtra el sensor a `Linux` y protocolos `HTTP/HTTPS/DNS/PostgreSQL`, reduciendo drásticamente el árbol de firmas compilado por `ipsengine`.
3. **Filtrado por Severidad (`severity`):** En producción suele aplicarse `block`/`reset` sobre `Critical` y `High`, y `monitor` o `default` sobre `Medium`/`Low`/`Info` según tolerancia al riesgo.
4. **Despliegue en Dos Fases y `Signature Overrides`:** Nunca despliegues un sensor IPS nuevo directamente en modo `block` sobre una red desconocida. Opera **5 a 7 días en modo `monitor`** (`set action monitor` o usando el sensor predefinido `sniffer`), audita los falsos positivos reales en FortiView/FortiAnalyzer, ajusta excepciones puntuales con `signature overrides` (por ID de firma o IP origen/destino) y luego promueve a `block` / `reset`.
5. **Captura Forense (`log-packet enable`):** Al habilitar `log-packet`, FortiGate adjunta al registro del log los bytes exactos del paquete que disparó la firma IPS, permitiendo al SOC verificar si se trató de un ataque real (por ejemplo, inyección JNDI `${jndi:ldap://...}` de Log4Shell) o de una cadena benigna en una aplicación interna.

---

## 3. DoS Policies y Protección contra Inundaciones (Capa Pre-Sesión)

Las **DoS Policies** no reemplazan a un sistema anti-DDoS volumétrico de operador (*upstream scrubbing*) cuando un enlace de 1 Gbps recibe 20 Gbps de basura, pero sí salvan al firewall de colapsar ante ataques de agotamiento de estado (**SYN Flood**, **Session Flood**) o escaneos internos agresivos en LAN.

| Anomalía DoS | Mecánica del Ataque | Umbral Inicial Recomendado | Acción Recomendada y Matiz Operativo |
| :--- | :--- | :--- | :--- |
| **`tcp_syn_flood`** | Envío masivo de paquetes TCP `SYN` con IPs falsificadas sin completar el handshake `SYN-ACK / ACK` | `2000` pps (ajustar según tráfico real del enlace WAN) | `block` (o activar **SYN Proxy / SYN Cookie** en escenarios soportados por NP para validar el 3-way handshake antes de crear sesión) |
| **`tcp_port_scan`** | Un host sondea decenas o cientos de puertos distintos por segundo para enumerar servicios | `1000` intentos/seg | `monitor` primero (evitar bloquear servidores de monitoreo como PRTG/Zabbix/Nessus), luego `block` |
| **`udp_flood` / `icmp_flood`** | Saturación de colas de CPU/ancho de banda mediante ráfagas UDP/ICMP sin estado | `2000` pps (`UDP`) / `250` pps (`ICMP`) | `block` en interfaz WAN; cuidado en interfaces internas con tráfico VoIP/RTP o DNS intenso |
| **`ip_src_session`** | Un equipo infectado o proxy NAT intenta llenar toda la tabla de sesiones del FortiGate | `5000` sesiones por IP origen | `block` en redes de usuarios finales; **excluir** IPs de proxies internos, servidores DNS o balanceadores que concentran miles de conexiones |
| **`ip_dst_session`** | Ataque distribuido (DDoS ligero) dirigido a saturar conexiones hacia un servidor publicado concreto | `5000`–`15000` sesiones por IP destino | `block` acorde a la capacidad real del servidor web/balanceador detrás de la VIP |

---

## 4. Application Control (Inspección Profunda de Capa 7)

**Application Control** comparte la tubería del motor `ipsengine` para identificar más de **5,000 firmas de aplicaciones** independientemente del puerto empleado. Su potencia operativa radica en cuatro capacidades:
- **Control por Categorías, Riesgo o Firma Específica:** Puedes bloquear toda la categoría *Proxy* (`6`) y *P2P* (`2`), permitir *Business* y monitorear *GenAI/Cloud*.
- **Control Granular de Sub-Acciones:** Diferenciar entre `Facebook` (permitir lectura o bloquear por completo) y `Facebook_Video.Upload` o `WhatsApp_File.Transfer`.
- **Traffic Shaping por Aplicación:** En lugar de prohibir YouTube o actualizaciones de Microsoft (`Windows.Update`), puedes asignarles un *Traffic Shaper* garantizando que nunca consuman más del 15 % del enlace WAN.
- **Control de Evasión (`QUIC`, `DoH`, `SSH en puerto 443`):** Detectar y cortar túneles cifrados ocultos sobre puertos web estándar.

### Comparativa de Acciones en IPS y Application Control

| Acción | Comportamiento en Red | Registro y Cuarentena | Cuándo Utilizarla |
| :--- | :--- | :--- | :--- |
| **`Allow` / `Pass`** | Permite el flujo sin interrupción | No registra por defecto en Application Control (salvo habilitado) | Aplicaciones críticas corporativas ya validadas |
| **`Monitor`** | Permite el flujo íntegro | **Registra log UTM completo** | Fase de descubrimiento (*Shadow IT* audit) y validación previa de IPS |
| **`Block` / `Drop`** | Descarta silenciosamente los paquetes coincidentes (y opcionalmente envía página de reemplazo HTTP en App Control) | **Registra log** | Mitigación de exploits IPS en tráfico WAN o bloqueo limpio de aplicaciones |
| **`Reset`** | Envía paquetes TCP `RST` hacia cliente y servidor para cerrar el socket de inmediato | **Registra log** | Recomendado en firmas IPS TCP cuando se quiere liberar rápido el recurso de la aplicación cliente/servidor |
| **`Quarantine`** | Bloquea la sesión y añade la IP atacante (o víctima) a la lista de bloqueo total del firewall durante `N` minutos/horas | **Registra log** y aparece en `diagnose user quarantine list` | Escaneos agresivos, intentos repetidos de explotación RCE o ataques de fuerza bruta |

---

## 5. Configuración Completa en FortiOS CLI (IPS, DoS Policy, Application Control y Política)

```fortigate
# 1. Sensor IPS especifico para servidores Web/Linux publicados en DMZ con cuarentena y captura forense
config ips sensor
    edit "IPS_DMZ_LINUX_WEB"
        set comment "Proteccion DMZ servidores web Linux con override seguro y captura de paquetes"
        config entries
            edit 1
                set location server
                set severity critical high
                set os Linux
                set protocol HTTP HTTPS DNS SSH
                set status enable
                set action reset
                set log enable
                set log-packet enable
                set quarantine attacker
                set quarantine-expiry 30m
            next
            edit 2
                set location server
                set severity medium
                set os Linux
                set status enable
                set action monitor
                set log enable
            next
        end
        # Ejemplo de Signature Override para un falso positivo puntual de una API interna (Rule ID 41510)
        config override
            edit 41510
                set status enable
                set action pass
                set log enable
            next
        end
    next
end

# 2. DoS Policy temprana en interfaz WAN (port1) excluyendo IP de monitoreo autorizado
config firewall address
    edit "SRV_MONITOREO_SOC"
        set subnet 198.51.100.50 255.255.255.255
    next
end

config firewall DoS-policy
    edit 1
        set name "DOS_WAN_PROTECTION"
        set interface "port1"
        set srcaddr "all"
        set dstaddr "all"
        set service "ALL"
        config anomaly
            edit "tcp_syn_flood"
                set status enable
                set log enable
                set action block
                set threshold 2000
            next
            edit "tcp_port_scan"
                set status enable
                set log enable
                set action block
                set threshold 1000
            next
            edit "udp_flood"
                set status enable
                set log enable
                set action block
                set threshold 2500
            next
            edit "ip_src_session"
                set status enable
                set log enable
                set action block
                set threshold 5000
            next
        end
    next
end

# 3. Application Control L7: bloquear P2P (cat 2), Proxies (cat 6), Acceso Remoto (cat 7) y QUIC/DoH
config application list
    edit "APP_CTRL_CORP_STRICT"
        set comment "Bloqueo de evasion QUIC/DoH, P2P, Proxies y herramientas de acceso remoto"
        set deep-app-inspection enable
        set unknown-application-action pass
        set unknown-application-log enable
        config entries
            edit 1
                set category 2 6
                set action block
                set log enable
            next
            edit 2
                set application 39441 15832 40595 45063
                set action block
                set log enable
            next
            edit 3
                set category 5
                set action monitor
                set log enable
            next
        end
    next
end

# 4. Aplicar Sensor IPS y Application Control en Politica LAN->WAN y WAN->DMZ
config firewall policy
    edit 25
        set name "WAN_TO_DMZ_WEB_VIP"
        set srcintf "port1"
        set dstintf "port3"
        set action accept
        set srcaddr "all"
        set dstaddr "VIP_PORTAL_WEB_DMZ"
        set schedule "always"
        set service "HTTPS"
        set inspection-mode flow
        set utm-status enable
        set ssl-ssh-profile "SSL_SERVER_OFFLOAD_DMZ"
        set ips-sensor "IPS_DMZ_LINUX_WEB"
        set logtraffic all
    next
end
```

---

## 6. Escenario Práctico Resuelto: Falso Positivo de IPS sobre una API REST y Evasión de AnyDesk

Durante una auditoría tras activar `IPS_DMZ_LINUX_WEB` y `APP_CTRL_CORP_STRICT`:
1. **Incidente 1 (API REST bloqueada):** Un partner reportó cortes `TCP RST` intermitentes al enviar payloads JSON extensos hacia la DMZ. Al revisar `Log & Report > Intrusion Prevention` junto con la captura `log-packet`, el arquitecto detectó que una firma genérica (`HTTP.URI.Long.Query` / ID `41510`) disparaba un falso positivo sobre tokens JWT extensos en la cabecera `Authorization`. En lugar de apagar todo el sensor IPS, se añadió un `config override` específico para el ID `41510` con acción `pass` (manteniendo el log de auditoría) o restringido únicamente a la IP del partner mediante `exempt-ip`.
2. **Incidente 2 (Evasión con AnyDesk):** Un empleado intentó usar AnyDesk saliendo por TCP/443. Aunque el puerto 443 estaba abierto para HTTPS, el perfil `LAN_WEB_INSPECTION` contaba con `certificate-inspection` / `deep-inspection` y `APP_CTRL_CORP_STRICT`. Al analizar el primer paquete del handshake TLS (SNI/certificado `*.anydesk.com` y patrón binario inicial), `ipsengine` identificó la firma de aplicación **AnyDesk** en menos de 3 paquetes y ejecutó el bloqueo inmediato registrando el usuario FSSO responsable.

---

## 7. Comandos de Verificación y Salidas Reales de Diagnóstico (`ipsengine`)

```fortigate
# 1. Consultar estado de procesos ipsengine, utilización de memoria y versión de firmas IPS
FGT-CORE-01 # diagnose test application ipsmonitor 1
pid = 1842, engine = 0, alive = 1, active = 1
pid = 1843, engine = 1, alive = 1, active = 1
IPS Engine Version: 7.00314
IPS Database Version: 28.00892 (Extended)
Shared memory usage: 214 MB

# 2. Ver estadísticas globales de detecciones, paquetes procesados y memoria IPS
FGT-CORE-01 # diagnose ips session list
total ips sessions: 412, tcp: 389, udp: 23

# 3. Listar anomalías DoS disparadas en tiempo real (contadores > 0 indican ataque o umbral bajo)
FGT-CORE-01 # diagnose ips anomaly list
list nids anomaly:
id=1 policy=1 name=tcp_syn_flood status=enable action=block threshold=2000 count=14820
id=2 policy=1 name=tcp_port_scan status=enable action=block threshold=1000 count=0

# 4. Consultar IPs actualmente en cuarentena por IPS y limpiar manualmente si fuese falso positivo
FGT-CORE-01 # diagnose user quarantine list
IP               Expiry                   Created                  Source
203.0.113.77     2026-12-08 07:12:40      2026-12-08 06:42:40      ips

FGT-CORE-01 # diagnose user quarantine delete src4 203.0.113.77
```

> **Comando de emergencia controlado (`ipsmonitor 99`):** Si tras una actualización anómala de firmas el proceso `ipsengine` consumiera memoria anormalmente, `diagnose test application ipsmonitor 99` reinicia limpiamente los trabajadores IPS sin reiniciar el firewall completo (aunque debe evitarse en horas pico porque interrumpe brevemente sesiones inspeccionadas).

---

## Errores comunes y troubleshooting en producción

1. **Application Control no identifica tráfico HTTPS moderno (TLS 1.3) o aplicaciones móviles:**
   - **Causa:** La política de firewall tiene `set ssl-ssh-profile "no-inspection"` (sin inspección SSL), impidiendo a `ipsengine` leer siquiera el campo **SNI** o el certificado del servidor en TLS 1.3 (donde los certificados viajan cifrados tras el `Server Hello`).
   - **Solución:** Asociar obligatoriamente al menos `certificate-inspection` (mínimo para SNI) o `deep-inspection` junto con `set deep-app-inspection enable` en el perfil de Application Control.
2. **Una política `DoS-policy` bloquea el servidor DNS corporativo o el escáner de vulnerabilidades autorizado:**
   - **Causa:** El umbral de `ip_src_session` (`5000`) o `tcp_port_scan` (`1000`) es inferior a la tasa legítima de un servidor DNS recursivo o de una herramienta Nessus/Qualys del equipo de seguridad.
   - **Solución:** Crear una `DoS-policy` específica ubicada **encima** de la general con origen la IP del escáner/DNS y anomalías deshabilitadas o en modo `monitor`.
3. **Pico repentino de CPU al 99 % causado por el proceso `ipsengine`:**
   - **Causa:** Sensor IPS mal diseñado con todas las firmas activadas (`all` severidades, `all` OS, `all` ubicaciones) aplicado sobre tráfico de alto volumen interno (respaldos NAS, replicación SQL).
   - **Solución:** Excluir tráfico interno de respaldo confiable o segmentar sensores IPS por `location` (`server` vs `client`), `os` y severidad `critical`/`high`/`medium`, y verificar descargas hardware con `diagnose sys npu-session list`.
4. **Fallo silencioso de IPS en políticas WAN→DMZ por cifrado SSL en el servidor web:**
   - **Causa:** El tráfico HTTPS llega cifrado hasta el servidor interno y el firewall nunca tuvo la clave privada del servidor para descifrarlo.
   - **Solución:** Para servidores propios en DMZ, importar el certificado + clave privada del servidor en FortiGate y configurar `ssl-ssh-profile` en modo **`protect-ssl-server`** (inspección de servidor entrante) para que IPS pueda inspeccionar los payloads HTTPS antes de que toquen el servidor web.

---

## Checklist de dominio y verificación rápida

- [ ] Segmentar sensores IPS por `location` (`server` en DMZ/VIPs, `client` en LAN→WAN), `os` y `severity` (`critical`/`high`/`medium`) en lugar de activar todas las firmas globalmente.
- [ ] Desplegar siempre sensores nuevos en modo `monitor` durante 5–7 días y depurar falsos positivos con `config override` antes de pasar a `block`/`reset`.
- [ ] Habilitar `set log-packet enable` en firmas críticas/altas para conservar captura forense del payload atacante.
- [ ] Proteger interfaces WAN con `DoS-policy` calibradas (midiendo tráfico pico legítimo primero en `monitor`) y excluir IPs de escáneres SOC o proxies compartidos.
- [ ] Combinar **Application Control** con al menos `certificate-inspection` (ideal `deep-inspection`) y bloquear **QUIC** / **DoH** para evitar evasiones L7.
- [ ] Verificar periódicamente `diagnose test application ipsmonitor 1` y `diagnose user quarantine list` para detectar bloqueos legítimos por cuarentena automática.
