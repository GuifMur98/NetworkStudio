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
## Explicit Web Proxy & Transición hacia ZTNA
Aunque el modo transparente domina el perímetro, muchas organizaciones reguladas aún exigen **Explicit Web Proxy** (puerto típico **TCP 8080** o **3128**) mediante archivo **PAC/WPAD** para exigir encabezados `Proxy-Authorization` y auditar exactamente qué usuario solicita cada recurso web.
```text
config web-proxy explicit
    set status enable
    set http-incoming-port 8080
end
config system interface
    edit "port2"
        set explicit-web-proxy enable
    next
end
config firewall proxy-policy
    edit 1
        set proxy explicit-web
        set dstintf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set service "webproxy"
        set action accept
        set utm-status enable
        set webfilter-profile "default"
    next
end
```

## Traffic Shaping y DoS Protection
- **Traffic Shapers (`config firewall shaper`):** Limitan `maximum-bandwidth` y priorizan (`guaranteed-bandwidth`, prioridad `high/medium/low`) para proteger VoIP/SIP frente a descargas masivas mediante `traffic-shaping-policy`.
- **DoS Policies (`config firewall DoS-policy`):** Detectan ráfagas `tcp_syn_flood`, `udp_flood`, `ip_src_session` o `tcp_port_scan` descartando tráfico malicioso antes de agotar las sesiones del firewall.

## Fortinet Security Fabric (CSF)
Mediante `config system csf`, el firewall raíz (`group-name`) descubre downstream FortiGates, switches y APs, comparte indicadores de compromiso (IoC) en tiempo real y dispara **Automation Stitches** (por ejemplo, poner en cuarentena automática una IP infectada).
