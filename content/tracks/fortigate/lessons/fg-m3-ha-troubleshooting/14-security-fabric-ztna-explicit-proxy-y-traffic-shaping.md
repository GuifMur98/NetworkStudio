---
title: "Security Fabric, Explicit Proxy, ZTNA y Traffic Shaping / DoS Policies"
order: 14
duration: 45
objectives:
  - "Desplegar un FortiGate como Explicit Web Proxy aplicando autenticación proxy-policy y filtrado URL."
  - "Aplicar QoS empresarial mediante Traffic Shapers compartidos/por-IP y proteger el borde con DoS Policies basadas en umbrales de sesión."
  - "Integrar múltiples FortiGate y FortiAnalyzer en una topología unificada de Fortinet Security Fabric (CSF)."
examTopics: ["Explicit-Proxy", "Traffic-Shaping", "Security-Fabric"]
lab: "fg-20-explicit-proxy-ztna"
quiz:
  - q: "¿En qué tabla separada de FortiOS se evalúa el tráfico dirigido explícitamente a la IP:puerto del Explicit Web Proxy (por defecto TCP 8080)?"
    options:
      - "En `config firewall proxy-policy`, no en `config firewall policy` estándar"
      - "En la tabla de rutas estáticas únicamente"
      - "En `config system ha`"
      - "En las ACLs de BGP"
    answer: 0
    explain: "Explicit Proxy intercepta la conexión TCP en el listener del firewall y aplica políticas dedicadas en `firewall proxy-policy`."
  - q: "¿Cuál es la diferencia entre un **Shared Shaper** y un **Per-IP Shaper** en FortiOS?"
    options:
      - "Shared Shaper aplica límite de ancho de banda agregado a toda la regla de firewall; Per-IP Shaper garantiza o limita el ancho de banda equitativamente por cada IP individual"
      - "Per-IP Shaper bloquea todo ICMP"
      - "Shared Shaper solo funciona con IPv6"
      - "No hay diferencia técnica"
    answer: 0
    explain: "Por ejemplo, `Per-IP 5 Mbps` evita que un solo usuario consumiendo descargas sature a toda la sucursal."
  - q: "¿Qué evalúa una **DoS Policy** (`config firewall DoS-policy`) antes incluso de consultar la tabla principal de políticas?"
    options:
      - "Anomalías de tasa (SYN flood, UDP flood, port scan, exceso de sesiones por srcip/dstip) protegiendo recursos antes de crear sesiones en tabla"
      - "La validez de licencias de Windows"
      - "La velocidad de los ventiladores"
      - "Las rutas BGP locales"
    answer: 0
    explain: "DoS Policies actúan tempranamente sobre paquetes anómalos con umbrales configurable `threshold` y acciones `block`/`monitor`."
  - q: "¿Qué componente obligatorio debe conectarse al Root FortiGate para activar plenamente la telemetría y topología de un **Fortinet Security Fabric (CSF)**?"
    options:
      - "Un FortiAnalyzer autorizado junto al rol `config system csf set status enable`"
      - "Un servidor TFTP sin contraseña"
      - "Un hub USB local"
      - "Un switch no administrable únicamente"
    answer: 0
    explain: "FortiAnalyzer centraliza los logs/telemetría entre el Root FGT y los Downstream FGT/FortiSwitch/FortiAP del Fabric."
---
## Para qué sirve este tema

Los firewalls perimetrales modernos en entornos NSE7 no se limitan a filtrar paquetes en un único nodo: coordinan telemetría entre múltiples equipos mediante **Fortinet Security Fabric (CSF)**, controlan la calidad de servicio de aplicaciones críticas con **Traffic Shaping**, protegen sus propias tablas de sesiones frente a ataques volumétricos con **DoS Policies** y responden a requisitos de cumplimiento o acceso granular mediante **Explicit Web Proxy** y **ZTNA (Zero Trust Network Access)**. Dominar estas capacidades avanzadas te permite diseñar perímetros resilientes frente a abuso de ancho de banda, denegación de servicio y acceso remoto sin confianza implícita.

## 1. Explicit Web Proxy y Transición hacia ZTNA

Aunque el firewall transparente en línea domina el mercado, sectores financieros, gubernamentales y educativos siguen exigiendo **Explicit Web Proxy** (normalmente escuchando en **TCP 8080** o **3128**) distribuido mediante archivos **PAC/WPAD**. A diferencia del tráfico estándar evaluado en `config firewall policy`, las peticiones dirigidas directamente al socket del proxy explícito se procesan en una tabla independiente: **`config firewall proxy-policy`**. Esto permite exigir encabezados `Proxy-Authorization` (autenticación Kerberos/NTLM/Basic sin portal cautivo intrusivo) y aplicar inspección proxy completa sobre HTTP/HTTPS.

Como evolución natural del Explicit Proxy y la VPN tradicional, **ZTNA (Access Proxy)** en FortiOS 7.x publica aplicaciones internas específicas sobre HTTPS (`config firewall access-proxy`) verificando en cada petición HTTP el certificado de dispositivo emitido por FortiClient EMS y las etiquetas de postura de seguridad (*Security Posture Tags*, por ejemplo `OS-Actualizado` o `AV-Activo`), eliminando el acceso L3 amplio a toda la subred LAN.

```text
config web-proxy explicit
    set status enable
    set http-incoming-port 8080
    set https-incoming-port 8080
end

config system interface
    edit "port2"
        set explicit-web-proxy enable
    next
end

config firewall proxy-policy
    edit 1
        set name "EXPLICIT_PROXY_CORP"
        set proxy explicit-web
        set dstintf "port1"
        set srcaddr "NET_LAN"
        set dstaddr "all"
        set service "webproxy"
        set action accept
        set schedule "always"
        set utm-status enable
        set ssl-ssh-profile "certificate-inspection"
        set webfilter-profile "default"
        set logtraffic all
    next
end
```

## 2. Traffic Shaping (QoS) y DoS Policies en el Borde

Cuando un usuario inicia una descarga masiva o sincronización en la nube, puede consumir el 100 % del enlace WAN y degradar llamadas VoIP/SIP o sesiones críticas ERP. FortiOS controla el ancho de banda mediante **`config firewall shaper`** combinado con **`config firewall traffic-shaping-policy`** (desacoplado de las políticas de seguridad principales desde FortiOS 6.x/7.x):

| Mecanismo de protección / QoS | Contexto CLI en FortiOS | Cómo actúa sobre el tráfico |
| :--- | :--- | :--- |
| **Shared Shaper** | `config firewall shaper traffic-shaper` | Aplica un límite máximo y ancho garantizado agregado compartido entre todas las sesiones que coinciden con la regla |
| **Per-IP Shaper** | `config firewall shaper per-ip-shaper` | Impone un límite individual equitativo por cada IP origen/destino (ej. máximo 5 Mbps por usuario) |
| **DoS Policy (IPv4/IPv6)** | `config firewall DoS-policy` | Evalúa umbrales de paquetes/sesiones por segundo (`tcp_syn_flood`, `udp_flood`, `ip_src_session`, `tcp_port_scan`) **antes** de crear sesiones normales |

Una **DoS Policy** protege los recursos de CPU y memoria del propio FortiGate y de los servidores DMZ tras él. Por ejemplo, al configurar `tcp_syn_flood` con `threshold 2000` y `action block` (o `set syn-cookie` en modelos compatibles), el firewall descarta ráfagas anómalas antes de agotar la tabla de sesiones estatal.

```text
config firewall shaper per-ip-shaper
    edit "LIMIT_5MBPS_USER"
        set max-bandwidth 5120
        set bandwidth-unit kbps
    next
end

config firewall traffic-shaping-policy
    edit 1
        set name "LIMITAR_STREAMING_POR_IP"
        set status enable
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "NET_LAN"
        set dstaddr "all"
        set service "ALL"
        set application 37918
        set per-ip-shaper "LIMIT_5MBPS_USER"
    next
end
```

## 3. Fortinet Security Fabric (CSF) y Automation Stitches

**Fortinet Security Fabric (CSF)** interconecta un **Root FortiGate** con múltiples FortiGates *Downstream*, FortiSwitch, FortiAP, FortiClient EMS y un **FortiAnalyzer obligatorio** para telemetría compartida. Al activar `config system csf`, los dispositivos sincronizan la vista topológica, comparten objetos de dirección e indicadores de compromiso (IoC) y ejecutan respuestas automatizadas (**Automation Stitches**) cuando ocurre un incidente: por ejemplo, si FortiAnalyzer o el IPS detectan un ataque crítico desde `10.10.20.77`, el Root FortiGate puede enviar un correo al SOC, ejecutar un webhook hacia Jira/Slack y aplicar cuarentena automática al puerto del FortiSwitch donde está conectado el host comprometido.

```text
diagnose sys csf upstream
diagnose sys csf downstream
diagnose firewall dos-policy list
diagnose test application wad 2200
```

## Errores comunes

- Configurar un **Explicit Web Proxy** activando `web-proxy explicit` pero olvidar habilitar `set explicit-web-proxy enable` en la interfaz LAN (`port2`) o crear la regla en `firewall policy` en lugar de `firewall proxy-policy`.
- Usar un **Shared Shaper** de 10 Mbps pensando que cada usuario tendrá 10 Mbps: en realidad todos los usuarios compartirán esos 10 Mbps en conjunto; cuando necesitas equidad por estación debes emplear `per-ip-shaper`.
- Activar **DoS Policies** en modo `block` directamente en producción sin haber pasado primero por una etapa de línea base en modo `monitor`, provocando falsos positivos ante picos legítimos de tráfico (como servidores proxy salientes o escáneres de vulnerabilidades autorizados).
- Intentar levantar el **Security Fabric (CSF)** sin conectar y autorizar primero un **FortiAnalyzer** en el Root FortiGate, dejando incompletas la telemetría y correlación multi-dispositivo.

## Checklist antes de avanzar

- [ ] Diferenciar dónde se evalúan políticas estándar (`firewall policy`) frente a proxy explícito (`firewall proxy-policy`).
- [ ] Elegir correctamente entre **Shared Shaper** (agregado) y **Per-IP Shaper** (por dirección individual).
- [ ] Ajustar umbrales de **DoS Policy** en `monitor` antes de pasar a `block` para evitar cortes legítimos.
- [ ] Verificar la jerarquía del Security Fabric y estado del proxy WAD con `diagnose sys csf` y `wad`.
