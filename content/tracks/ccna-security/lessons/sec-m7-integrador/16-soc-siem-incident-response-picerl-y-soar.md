---
title: "Operaciones SOC, Correlación SIEM (Syslog/auditd/NetFlow), Ciclo PICERL y SOAR"
order: 16
duration: 50
objectives:
  - "Estructurar las funciones del SOC en niveles Tier 1, Tier 2 y Tier 3 e integrar fuentes de telemetría Syslog, Linux auditd y NetFlow en un SIEM."
  - "Ejecutar las seis fases del ciclo de respuesta a incidentes PICERL preservando la cadena de custodia forense según el orden de volatilidad."
  - "Diseñar playbooks SOAR y mapear IoCs y TTPs detectados al marco MITRE ATT&CK."
examTopics: ["SY0-701 4.1", "SCOR 6.1"]
lab: "sec-34-incident-response-siem-y-auditd"
quiz:
  - q: "Durante la fase de Containment de PICERL ante un servidor Linux comprometido con posible exfiltración en memoria, ¿por qué NO se debe apagar el servidor desconectando el cable de corriente inmediatamente?"
    options:
      - "Porque destruiría la evidencia volátil en memoria RAM, conexiones de red activas y procesos en ejecución, además de alertar al atacante antes de capturar IoCs; conviene aislar la red por ACL/firewall o snapshot primero"
      - "Porque apagar el servidor borra automáticamente las reglas de Syslog ya enviadas al SIEM"
      - "Porque auditd solo guarda registros si el servidor se reinicia tres veces"
      - "Porque el protocolo NetFlow requiere que el equipo esté apagado para exportar flujos"
    answer: 0
    explain: "Según el orden de volatilidad (RFC 3227), la RAM, tabla de sockets y procesos desaparecen al cortar la energía; el aislamiento lógico de red contiene el ataque preservando el estado forense."
  - q: "¿Qué fuente de telemetría complementa a Syslog y Linux auditd permitiendo detectar escaneos internos, movimientos laterales y exfiltración volumétrica aunque el malware no genere logs de aplicación?"
    options:
      - "NetFlow / IPFIX exportado desde routers y switches de núcleo"
      - "Registros TXT SPF publicados en el DNS externo"
      - "Archivo /etc/fstab del servidor"
      - "Banner MOTD de las líneas VTY"
    answer: 0
    explain: "NetFlow/IPFIX registra metadatos de cada flujo IP (origen, destino, puertos, bytes y duración) en el plano de red, revelando beaconing C2 o transferencias anómalas invisibles en logs locales."
  - q: "En la configuración de Linux auditd, ¿qué significa definir la regla '-w /etc/sudoers -p wa -k priv_sudoers'?"
    options:
      - "Vigila el archivo /etc/sudoers ante cualquier intento de escritura (w) o cambio de atributos/permisos (a) etiquetando los eventos con la clave de búsqueda 'priv_sudoers'"
      - "Bloquea por completo el comando sudo para todos los administradores"
      - "Envía el contenido de /etc/sudoers por correo cada hora"
      - "Cifra el archivo /etc/sudoers con AES-256"
    answer: 0
    explain: "El parámetro -w establece un watch de archivo, -p wa monitorea write y attribute change (chmod/chown), y -k asigna un identificador para consultar con ausearch -k priv_sudoers."
  - q: "¿Qué función cumple una plataforma SOAR dentro de un SOC moderno frente al SIEM?"
    options:
      - "Mientras el SIEM recolecta y correlaciona logs para generar alertas, el SOAR ejecuta playbooks automatizados de enriquecimiento, apertura de tickets y contención orquestada contra firewalls, EDR o routers"
      - "El SOAR reemplaza el protocolo TCP en toda la red corporativa"
      - "El SOAR únicamente genera certificados X.509 para Cisco AnyConnect"
      - "El SIEM aplica parches al kernel Linux mientras el SOAR sustituye al hipervisor"
    answer: 0
    explain: "SIEM se enfoca en ingesta, normalización y correlación analítica; SOAR consume esas alertas para automatizar respuestas repetitivas (enriquecer IPs, aislar endpoints, aplicar ACLs) reduciendo el MTTR."
---

## Para qué sirve este tema

Ninguna defensa preventiva garantiza un 0% de incidentes. Cuando una credencial filtrada o una vulnerabilidad *zero-day* compromete un servidor, la diferencia entre un incidente contenido y una parada operativa total depende del **MTTD** (*Mean Time to Detect*) y el **MTTR** (*Mean Time to Respond*). Un **SOC** respaldado por correlación **SIEM** (**Syslog**, **`auditd`**, **NetFlow**), el ciclo **PICERL** y playbooks **SOAR** transforma alertas aisladas en respuesta rápida con evidencia forense íntegra.

## Arquitectura SOC (Tier 1/2/3) y Correlación SIEM

Un **SOC (*Security Operations Center*)** divide la operación diaria y la respuesta ante intrusiones en tres niveles de escalado bien definidos para evitar la fatiga por alertas:

- **Tier 1 (Triaje 24×7):** Monitorea la cola en tiempo real del SIEM, descarta falsos positivos, ejecuta enriquecimiento inicial (reputación IP/hash, propietario del activo) y escala incidentes confirmados.
- **Tier 2 (Respuesta a Incidentes):** Investiga en profundidad correlacionando logs de host, capturas PCAP y flujos NetFlow/IPFIX; ejecuta contención, erradicación y recuperación coordinada.
- **Tier 3 (*Threat Hunting* e Ingeniería):** Busca adversarios de forma proactiva (*assume breach*) sin esperar alertas previas, desarrolla nuevas reglas de correlación y realiza análisis técnico de artefactos maliciosos.

```text
[SRV-MON: auditd + rsyslog] --TCP 514/TLS 6514--> [SIEM Collector / Normalizer]
[R-CORE: Syslog + NetFlow v9/IPFIX] -------------> [Motor Correlación + Threat Intel] --> [Alerta -> SOAR]
```

En Linux, **`auditd`** registra llamadas al sistema del kernel imposibles de ocultar por un usuario sin privilegios. Las reglas persistentes se guardan en `/etc/audit/rules.d/`:

```bash
# /etc/audit/rules.d/99-identity-watch.rules
-w /etc/passwd -p wa -k identity_passwd
-w /etc/shadow -p wa -k identity_shadow
-w /etc/sudoers -p wa -k priv_sudoers
-w /etc/sudoers.d/ -p wa -k priv_sudoers
-a always,exit -F arch=b64 -F euid=0 -S execve -k root_commands
```

Tras compilarlas con `sudo augenrules --load`, el agente **`rsyslog`** las reenvía por TCP confiable (`@@`) hacia `SIEM-COLLECTOR` con cola en disco ante caídas de red:

```text
# /etc/rsyslog.d/50-siem.conf
$ActionQueueType LinkedList
$ActionQueueFileName siem_fwd_queue
$ActionResumeRetryCount -1
*.* @@10.80.20.50:514
```

Durante la investigación en `SRV-MON`, `ausearch` filtra los eventos etiquetados y resuelve UIDs a nombres legibles:

```bash
sudo ausearch -k priv_sudoers -i
sudo ausearch -k identity_passwd -i
```

## Ciclo Oficial PICERL y Cadena de Custodia Forense

El marco **PICERL** (SANS / NIST SP 800-61) ordena la respuesta a incidentes en seis fases:

| Fase PICERL | Objetivo Operativo | Acciones Técnicas Clave |
| :--- | :--- | :--- |
| **1. Preparation** | Preparar personas y telemetría previa | Backups inmutables 3-2-1, `auditd` + `rsyslog` hacia SIEM, plantillas ACL |
| **2. Identification** | Detectar, validar y dimensionar el incidente | Correlacionar `auditd` + `NetFlow` + NGFW, confirmar IoCs, declarar severidad |
| **3. Containment** | Frenar propagación sin destruir evidencia | Corto plazo: `nftables` / ACL `R-CORE` / aislamiento EDR; largo plazo: segmentación |
| **4. Eradication** | Eliminar persistencia y causa raíz | Limpiar *webshells*, `cron`, llaves SSH anómalas; rotar credenciales y parchar |
| **5. Recovery** | Restaurar operación limpia bajo vigilancia | Recuperar desde copias verificadas o imagen dorada; monitoreo intensivo |
| **6. Lessons Learned** | Cerrar brechas organizativas y técnicas | Post-mortem (7–14 días), ajustar reglas SIEM y automatizar nuevos playbooks |

Para que la evidencia sea admisible, la **cadena de custodia** documenta quién, cuándo, cómo y dónde adquirió cada artefacto junto con su **hash SHA-256** verificado en cada traspaso. La captura respeta estrictamente el **orden de volatilidad (RFC 3227)**: registros de CPU → memoria RAM → tabla de procesos/sockets (`ps`, `ss`) → discos temporales y permanentes → logs remotos en SIEM y respaldos.

## Playbooks SOAR, IoCs y Marco MITRE ATT&CK

Mientras los **IoCs** (*Indicators of Compromise* como IPs o hashes SHA-256) cambian fácilmente, los **TTPs** (*Tactics, Techniques, and Procedures*) describen el comportamiento del atacante catalogado en **MITRE ATT&CK**:

| Táctica MITRE ATT&CK | Técnica (ID) | Telemetría que la Detecta | Respuesta Automatizada en SOAR |
| :--- | :--- | :--- | :--- |
| **Persistence** | `T1098` Account Manipulation | `auditd` (`-w /etc/passwd`) | Crear ticket P1, bloquear usuario nuevo y alertar al SOC |
| **Privilege Escalation** | `T1548.003` Sudo Abuse | `auditd` (`-w /etc/sudoers`, `execve`) | Correlacionar sesión SSH origen y revocar token MFA/sesión |
| **Command & Control** | `T1071` App Layer Protocol | `NetFlow` (beaconing) + DNS | Enriquecer IP en Threat Intel; si score alto, bloquear en NGFW |
| **Exfiltration** | `T1048` Exfiltration Alt Protocol | `NetFlow` (pico saliente) + `nftables` | Aislar host en EDR y aplicar `drop`/`deny` en `R-CORE` |

Un playbook **SOAR** automatiza enriquecimiento, apertura de tickets y contención coordinada manteniendo aprobación humana (*Human-in-the-Loop*) para bloqueos críticos:

```yaml
name: contain_suspicious_source_ip
trigger: siem_correlation_alert_high
steps:
  - id: enrich_ip
    action: threat_intel.lookup_ip
    input: "{{ alert.src_ip }}"
  - id: approval_gate
    action: soc_analyst.request_approval
    condition: "enrich_ip.malicious_score >= 80"
  - id: contain_network
    action: push_block_rule
    targets:
      - "R-CORE: ip access-list extended SOC-CONTAINMENT -> deny ip host {{ alert.src_ip }} any log"
      - "SRV-MON: nft add rule inet containment input ip saddr {{ alert.src_ip }} drop"
```

## Errores comunes

- **Apagar o formatear el servidor comprometido durante Containment:** Destruye memoria RAM, procesos y sockets activos impidiendo identificar el vector inicial.
- **Guardar logs de `auditd` y `syslog` solo en disco local:** Un atacante con acceso `root` borra `/var/log/` fácilmente; el reenvío remoto al SIEM es obligatorio.
- **Olvidar `augenrules --load` tras editar `/etc/audit/rules.d/`:** Sin recargar, el kernel mantiene solo las reglas anteriores hasta el próximo reinicio.
- **Ejecutar bloqueos SOAR automáticos sin *safelist*:** Un falso positivo puede aislar controladores de dominio, servidores DNS o el propio colector SIEM.

## Checklist antes de avanzar

- [ ] Diferencio roles **Tier 1**, **Tier 2** y **Tier 3** dentro del SOC.
- [ ] Configuro **`auditd`** (`/etc/audit/rules.d/`), envío **`rsyslog`** hacia SIEM y correlación con **NetFlow**.
- [ ] Aplico las seis fases **PICERL** respetando el **orden de volatilidad** y la **cadena de custodia SHA-256**.
- [ ] Mapeo **IoCs** y **TTPs** en **MITRE ATT&CK** y diseño playbooks **SOAR** con contención controlada.
