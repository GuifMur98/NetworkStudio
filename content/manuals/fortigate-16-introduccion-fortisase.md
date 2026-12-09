---
title: "FortiGate 16 · Introducción a FortiSASE, Zero Trust (ZTNA) y Edge Remoto"
order: 25
category: "Fortinet FortiGate"
description: "Arquitectura SASE convergente: convergencia de SD-WAN con Security Service Edge (SSE), FWaaS, SWG, CASB, Zero Trust Network Access (ZTNA) y FortiClient."
readTimeMinutes: 45
---

# Manual Técnico: FortiSASE, SSE y Zero Trust Network Access (ZTNA)

Durante décadas, la seguridad corporativa se construyó bajo el modelo de perímetro rígido (*Castillo y Foso*): los empleados trabajaban dentro de la oficina protegidos por el firewall central y, cuando viajaban o trabajaban desde casa, abrían un túnel VPN IPsec o SSL completo hacia el centro de datos para salir desde allí a Internet. En la era actual de trabajo híbrido y aplicaciones SaaS (Microsoft 365, Salesforce, Google Workspace, GitHub, AWS), ese diseño tradicional produce dos fallos graves: primero, el fenómeno del **Hairpinning** (tromboning), donde el tráfico de un usuario remoto en Madrid hacia un servidor de Microsoft en Europa viaja primero hasta el datacenter corporativo solo para ser inspeccionado y volver a salir, destruyendo la latencia y saturando el enlace WAN central; segundo, la **confianza implícita excesiva** de la VPN clásica, que tras validar usuario y contraseña entrega acceso de red completo (L3) a subredes internas donde un equipo infectado puede propagar ransomware lateralmente.

**SASE (*Secure Access Service Edge*)** resuelve ambos problemas convergiendo las redes **SD-WAN** con servicios de seguridad entregados directamente desde la nube (**SSE — *Security Service Edge***) en puntos de presencia (**PoPs**) distribuidos globalmente cerca del usuario. Con **FortiSASE**, Fortinet unifica el mismo motor de inspección **FortiOS**, las firmas **FortiGuard**, el agente **FortiClient** y el control granular de **Zero Trust Network Access (ZTNA)** bajo una única plataforma operativa.

---

## 1. Arquitectura Convergente FortiSASE y Security Service Edge (SSE)

![Arquitectura convergente FortiSASE, SSE Cloud PoP y Zero Trust Network Access (ZTNA)](/illustrations/manuals/fortigate-16-introduccion-fortisase.svg)

En el modelo **FortiSASE**, el punto de cumplimiento de seguridad se traslada del edificio corporativo hacia los **FortiSASE Cloud PoPs** más cercanos al usuario remoto o a la micro-sucursal (*Thin Edge*):

1. **Endpoint Remoto con FortiClient:** El equipo portátil o móvil establece automáticamente un túnel cifrado hacia el PoP FortiSASE con menor latencia (*Geo-DNS / Anycast*). Paralelamente, FortiClient evalúa de forma continua la salud del dispositivo (*postura*: estado del antivirus, parches del sistema operativo, cifrado de disco BitLocker/FileVault, pertenencia a dominio) y la reporta hacia la nube.
2. **Inspección SSE en Cloud PoP:** Todo el tráfico hacia Internet y SaaS se inspecciona directamente en el PoP mediante **FWaaS**, **SWG**, **CASB**, **DLP** e **IPS/Sandboxing** antes de salir hacia el proveedor SaaS por rutas de peering de alta velocidad, eliminando el *Hairpinning* hacia la oficina central.
3. **Acceso Privado Zero Trust (ZTNA) y SPA (*Secure Private Access*):** Cuando el usuario remoto necesita acceder a una aplicación privada alojada en el centro de datos o en AWS/Azure (por ejemplo, un ERP interno, SSH o repositorio Git), el tráfico viaja desde el PoP hacia el **FortiGate HQ** (como **ZTNA Application Gateway** o mediante túnel **SD-WAN Hub**), validando identidad, certificado de dispositivo y etiqueta de postura en cada transacción individual.

### Los Cuatro Pilares Operativos de FortiSASE

| Pilar SASE | Siglas | Capacidad Técnica en FortiSASE | Valor Operativo Real |
| :--- | :--- | :--- | :--- |
| **Firewall as a Service** | **FWaaS** | Políticas NGFW completas, control de aplicaciones L7 e IPS de FortiOS aplicadas a todo el tráfico IP/TCP/UDP saliente del usuario | Consistencia total: un empleado en un aeropuerto recibe exactamente las mismas reglas NGFW que sentado en la oficina central |
| **Secure Web Gateway** | **SWG** | Inspección profunda **SSL/TLS**, Web Filtering por categorías FortiGuard, Antimalware en línea y DNS Security | Detiene phishing, descargas maliciosas y canales C2 en cualquier navegador sin saturar enlaces centrales |
| **Cloud Access Security Broker** | **CASB** | Visibilidad de *Shadow IT*, control de aplicaciones SaaS en línea y **Tenant Control** (restricción por inquilino HTTP header) | Permite iniciar sesión en el OneDrive/Google Workspace corporativo mientras bloquea cuentas personales gratuitas para frenar fuga de datos |
| **Zero Trust Network Access** | **ZTNA** | Acceso por aplicación mediante Proxy Inverso HTTPS/TCP con autenticación mutua **mTLS** y etiquetas dinámicas de postura | Elimina la exposición de subredes privadas completas y revoca el acceso automáticamente si el endpoint se vuelve inseguro |

---

## 2. Comparativa Profunda: VPN Tradicional vs ZTNA

| Criterio Arquitectónico | VPN Tradicional (IPsec / SSL Tunnel) | ZTNA en FortiOS / FortiSASE |
| :--- | :--- | :--- |
| **Superficie de Acceso** | Acceso L3 a rangos IP/subredes enteras una vez autenticado | **Acceso estricto por aplicación** (`erp.empresa.local`, `ssh://srv-git:22`) mediado por **Access Proxy** |
| **Modelo de Confianza** | Confianza implícita durante horas tras el login inicial | **Verificación Continua (Never Trust, Always Verify):** valida usuario (SAML/SSO) + certificado cliente emitido por EMS + postura en cada sesión |
| **Comprobación de Postura** | Estática al conectar (o inexistente) | **Dinámica en tiempo real:** si el usuario desactiva su EDR o conecta una red insegura, **EMS/FortiSASE** retira la etiqueta `Healthy` y corta la sesión ZTNA al instante |
| **Exposición Perimetral** | Requiere abrir puertos VPN y exponer servicios internos tras el túnel | Servidores internos ocultos; solo se publica un único **VIP Access Proxy** HTTPS (TCP/443 o 8443) sin conectividad directa IP |
| **Experiencia de Usuario** | El usuario debe abrir manualmente FortiClient, elegir perfil y conectar | **Transparente (*Always-On / On-Demand*):** el usuario abre su navegador o cliente SSH y FortiClient intercepta y negocia el túnel ZTNA automáticamente |

---

## 3. Mecánica Interna de ZTNA: EMS, Etiquetas de Postura y Flujo de Paquetes

Incluso antes de migrar toda la empresa a los PoPs en la nube de FortiSASE, un **FortiGate local con FortiOS 7.x** puede actuar como **ZTNA Application Gateway (Access Proxy)** integrado con **FortiClient EMS** (*Endpoint Management Server*). Comprender esta mecánica interna es clave porque es exactamente el mismo motor que opera en FortiSASE:

1. **Registro e Identidad del Endpoint:** FortiClient se registra en **EMS** (on-premise o FortiClient Cloud). EMS genera una **solicitud de certificado (CSR)** y emite un certificado X.509 único para el dispositivo junto con su **UID de FortiClient**, sincronizándolos en tiempo real hacia FortiGate mediante la API REST / WebSocket de `fctems` (puerto TCP/443 o 8013).
2. **Evaluación de Postura y ZTNA Tags:** EMS evalúa reglas de cumplimiento (ej. *"Windows Defender activo Y Windows 11 actualizado Y perteneciente al dominio AD"*). Si cumple, asigna la etiqueta lógica `Healthy_Endpoint` y la envía al FortiGate, donde aparece como un objeto dinámico dentro del demonio **`wad`**.
3. **Interceptación y Proxy Inverso (`wad`):** Cuando el usuario remoto abre `https://erp.empresa.com` (que resuelve por DNS público a la IP del VIP ZTNA del FortiGate), el demonio proxy **`wad`** inicia un handshake **TLS Mutuo (mTLS)**: exige al navegador/FortiClient presentar el certificado de dispositivo emitido por EMS y opcionalmente redirige a autenticación **SAML 2.0 (Entra ID / Okta / FortiAuthenticator)**.
4. **Decisión de Proxy Policy:** `wad` verifica tres factores simultáneamente: identidad del usuario + validez del certificado de dispositivo + presencia del UID en la lista dinámica de la **ZTNA Tag** exigida. Solo si los tres se cumplen, `wad` abre una conexión backend hacia el servidor real interno (`10.10.50.25:8080`), el cual jamás estuvo expuesto directamente al exterior.

---

## 4. Configuración Completa en CLI: ZTNA Access Proxy HTTP y TCP Forwarding en FortiGate

El siguiente ejemplo implementa en FortiOS 7.x la sincronización con FortiClient EMS, la publicación de una aplicación web interna (`/erp` hacia `10.10.50.25:8080`) y un servicio TCP privado (`SSH` hacia un servidor Git interno `10.10.50.40:22` usando *TCP Forwarding* ZTNA), protegidos por etiqueta de postura saludable y grupo de Active Directory / SAML.

```fortigate
# =========================================================================
# 1. INTEGRACIÓN CON FORTICLIENT EMS (SINCRONIZACIÓN DE CERTIFICADOS Y TAGS)
# =========================================================================
config endpoint-control fctems
    edit "EMS_CORP"
        set status enable
        set server "10.10.1.30"
        set https-port 443
        set capabilities fabric-auth silent-approval websocket
        set preserve-ssl-session enable
    next
end

# =========================================================================
# 2. VIP ZTNA ACCESS PROXY EN INTERFAZ EXTERNA (UN SOLO PUERTO HTTPS)
# =========================================================================
config firewall vip
    edit "VIP_ZTNA_CORP"
        set type access-proxy
        set extip 203.0.113.30
        set extintf "port1"
        set server-type https
        set extport 8443
        set ssl-certificate "Cert_Wildcard_Empresa"
    next
end

# =========================================================================
# 3. DEFINICIÓN DEL ACCESS PROXY (HTTP/HTTPS + TCP FORWARDING PARA SSH)
# =========================================================================
config firewall access-proxy
    edit "ZTNA_GATEWAY_CORP"
        set vip "VIP_ZTNA_CORP"
        set client-cert enable
        set auth-portal enable
        config api-gateway
            # Mapeo 1: Aplicación Web HTTPS (/erp -> Servidor interno HTTP 8080)
            edit 1
                set url-map "/erp"
                set service http
                set virtual-host "erp.empresa.com"
                config realservers
                    edit 1
                        set ip 10.10.50.25
                        set port 8080
                        set health-check enable
                        set health-check-proto http
                    next
                end
            next
            # Mapeo 2: Aplicación TCP no-HTTP (ej. SSH interno vía ZTNA TCP Forwarding)
            edit 2
                set url-map "/ssh-git"
                set service tcp-forwarding
                config realservers
                    edit 1
                        set address "SRV_GIT_INTERNO"
                        set mappedport 22
                    next
                end
            next
        end
    next
end

# =========================================================================
# 4. PROXY POLICY CON VERIFICACIÓN DE IDENTIDAD + ETIQUETA ZTNA (POSTURA)
# =========================================================================
config firewall proxy-policy
    edit 1
        set name "ZTNA_ALLOW_ERP_AND_GIT"
        set proxy access-proxy
        set access-proxy "ZTNA_GATEWAY_CORP"
        set srcintf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set ztna-ems-tag "EMS_CORP_Healthy_Endpoint"
        set groups "GRP_SAML_DESARROLLO"
        set action accept
        set schedule "always"
        set utm-status enable
        set ips-sensor "IPS_ZTNA_APPS"
        set logtraffic all
    next
end
```

> **Integración con FortiSASE SPA (*Secure Private Access*):** Cuando una organización utiliza **FortiSASE**, los PoPs en la nube establecen túneles **IPsec + BGP** hacia el Hub FortiGate corporativo (usando la misma arquitectura SD-WAN Overlay). De ese modo, los usuarios remotos conectados a cualquier PoP del mundo alcanzan aplicaciones privadas detrás del FortiGate HQ ya sea mediante túnel IP routed (SPA SD-WAN) o mediante políticas ZTNA Access Proxy gestionadas centralmente.

---

## 5. Verificación y Diagnóstico ZTNA / EMS en CLI

El diagnóstico ZTNA recae sobre dos componentes: el conector hacia EMS (`fctems`) y el demonio proxy **`wad`** que termina las sesiones TLS mutuas:

```fortigate
# 1. Confirmar autorización, túnel WebSocket y sincronización con FortiClient EMS
FGT-PERIMETRO # diagnose endpoint fctems test-connectivity "EMS_CORP"
Connection test was successful.
FortiClient EMS serial: FCTEMS8821000412
Websocket status: connected

# 2. Consultar los endpoints sincronizados, sus certificados UID y ZTNA Tags asignadas
FGT-PERIMETRO # diagnose endpoint record list | grep -A 8 "192.168"
# Y listar direcciones dinámicas resueltas por cada ZTNA Tag:
FGT-PERIMETRO # diagnose firewall dynamic list
List all dynamic addresses:
EMS_CORP_Healthy_Endpoint (ID 68):
        MAC: a4:83:e7:11:22:33  FCT_UID: 8B42A1C0...  IP: 185.40.12.90

# 3. Inspeccionar estadísticas y sesiones activas dentro del Proxy WAD ZTNA
FGT-PERIMETRO # diagnose wad stats ztna
ztna_total_req=1482  ztna_auth_pass=1470  ztna_tag_deny=12  ztna_cert_fail=0

# 4. Trazar en vivo un fallo de acceso ZTNA (solo durante diagnóstico y luego reset)
FGT-PERIMETRO # diagnose debug application wad -1
FGT-PERIMETRO # diagnose debug console timestamp enable
FGT-PERIMETRO # diagnose debug enable
```

Observa la salida de **`diagnose wad stats ztna`**: permite distinguir al instante si un usuario fue rechazado por fallo de certificado (`ztna_cert_fail`), por incumplimiento de postura (`ztna_tag_deny`) o por error de autenticación SAML/AD (`ztna_auth_pass` vs `total_req`).

---

## 6. Escenario Práctico Resuelto: Usuario Remoto Bloqueado Repentinamente en Aplicación ZTNA

**Contexto:** Un desarrollador que trabajaba normalmente desde casa en el portal `https://erp.empresa.com` (publicado por ZTNA Access Proxy) recibe repentinamente un error `403 Forbidden - Access Denied by ZTNA Policy` sin que nadie haya modificado las políticas de firewall.

**Paso 1 — Auditoría de contadores y registros ZTNA:** Al ejecutar `diagnose wad stats ztna`, se observa un incremento reciente en `ztna_tag_deny`. Luego, al revisar los logs de tráfico ZTNA en CLI (`execute log filter category 0`, `execute log filter field subtype ztna`, `execute log display`), aparece la sesión del usuario rechazada por la política implícita de proxy tras evaluar `EMS_CORP_Healthy_Endpoint`.

**Paso 2 — Verificación de postura del endpoint:** Al consultar `diagnose endpoint record list` filtrando por el nombre de usuario o equipo del desarrollador, se comprueba que su endpoint sí tiene certificado válido (`cert_valid=yes`), pero la etiqueta actual asignada por EMS cambió a `EMS_CORP_Vulnerable_AV_Disabled` en lugar de `EMS_CORP_Healthy_Endpoint`.

**Paso 3 — Resolución y demostración de Confianza Cero:** Al contactar al desarrollador, confirma que deshabilitó manualmente el módulo de protección en tiempo real del antivirus/EDR local para compilar un binario de pruebas. En una VPN tradicional, habría conservado acceso completo a toda la red interna durante horas poniendo en riesgo los servidores corporativos. Gracias al ciclo continuo **EMS + ZTNA**, en menos de 60 segundos el cambio de postura revocó su etiqueta saludable y cortó el acceso a la aplicación crítica sin intervención manual del equipo de seguridad. Una vez reactivado el EDR y re-sincronizada la telemetría en FortiClient, `EMS_CORP_Healthy_Endpoint` regresó automáticamente y el acceso se restableció de forma transparente.

---

## Errores Comunes y Troubleshooting en Producción

1. **El navegador solicita certificado cliente en bucle o devuelve error TLS al acceder al VIP ZTNA:** El certificado de dispositivo emitido por EMS no fue confiado o el certificado del servidor en `VIP_ZTNA_CORP` no coincide con el FQDN (`erp.empresa.com`), o el cliente no tiene **FortiClient** instalado/registrado en el mismo **EMS** autorizado en `fctems`.
2. **Estado `Pending authorization` al integrar FortiGate con EMS:** Por seguridad Fabric, tras configurar `config endpoint-control fctems`, debes aprobar explícitamente el certificado de EMS en FortiGate (`execute fctems verify` o desde *Security Fabric → Fabric Connectors*) **y** autorizar al FortiGate dentro de la consola web de FortiClient EMS.
3. **Olvidar `set client-cert enable` o usar `firewall policy` estándar en lugar de `firewall proxy-policy`:** El tráfico dirigido a un VIP de tipo `access-proxy` **no se evalúa** en `config firewall policy`; exige obligatoriamente reglas creadas bajo **`config firewall proxy-policy`** con `set proxy access-proxy`.
4. **Solución de problemas cuando ZTNA TCP Forwarding falla para SSH/RDP:** El cliente FortiClient debe recibir desde EMS la lista de **ZTNA Destinations** (`10.10.50.40:22` mapeado al Gateway `203.0.113.30:8443`) y el DNS corporativo/local debe resolver adecuadamente para que FortiClient intercepte la conexión TCP saliente antes de que salga directo por la puerta de enlace doméstica.
5. **Degradación de latencia por selección incorrecta de PoP en FortiSASE:** Si los usuarios utilizan servidores DNS locales de su ISP que no soportan *EDNS Client Subnet* o usan DoH de terceros que resuelven un PoP en otro continente, fuerza las consultas DNS a través del túnel FortiSASE (*DNS Proxy / Split DNS*) para garantizar conexión al PoP geográficamente óptimo.

---

## Checklist de Dominio y Verificación Rápida

- [ ] Comprendes la diferencia arquitectónica entre **VPN tradicional** (acceso L3 de red con confianza implícita) y **ZTNA / FortiSASE** (acceso por aplicación con verificación continua de identidad, certificado mTLS y postura).
- [ ] Identificas los cuatro pilares de **SSE** en FortiSASE: **FWaaS**, **SWG**, **CASB** y **ZTNA**.
- [ ] Integración `config endpoint-control fctems` autorizada bidireccionalmente y confirmada con `diagnose endpoint fctems test-connectivity`.
- [ ] VIP configurado con `set type access-proxy`, `config firewall access-proxy` mapeando servidores reales ocultos y reglas aplicadas en **`config firewall proxy-policy`** exigiendo `ztna-ems-tag`.
- [ ] Validado en producción con `diagnose wad stats ztna` y pruebas reales de degradación de postura (deshabilitar temporalmente el servicio evaluado en un equipo piloto y confirmar corte inmediato).
