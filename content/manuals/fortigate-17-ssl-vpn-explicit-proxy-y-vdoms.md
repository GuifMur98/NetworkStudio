---
title: "FortiGate 17 · SSL-VPN, Explicit Web Proxy, VDOMs y Virtual Wire Pair"
order: 33
category: "Fortinet FortiGate"
description: "Arquitectura avanzada de acceso remoto SSL-VPN (Web y Tunnel Mode), Explicit Web Proxy WAD con autenticación Kerberos/NTLMv2/SAML, segmentación Multi-Tenant con VDOMs, Inter-VDOM Links y Virtual Wire Pair L2."
readTimeMinutes: 50
---

# Manual Técnico: SSL-VPN, Explicit Web Proxy, VDOMs y Virtual Wire Pair en FortiOS

En despliegues empresariales de mediana y gran escala, un FortiGate rara vez opera únicamente como un firewall perimetral plano de una sola tabla de enrutamiento. Las organizaciones modernas exigen capacidades avanzadas que combinan acceso remoto cifrado sin fricción para teletrabajadores, inspección web explícita con políticas granulares de proxy, aislamiento lógico estricto entre unidades de negocio o clientes (multi-tenancy) y puntos de inserción transparente de Capa 2 para entornos donde no es viable alterar la topología IP existente. Dominar la interacción interna de **SSL-VPN**, **Explicit Web Proxy**, **Virtual Domains (VDOMs)** y **Virtual Wire Pairs (VWP)** resulta indispensable tanto para la operación en producción como para los exámenes avanzados de arquitectura Fortinet (NSE 4 / FCP y NSE 7 Enterprise Firewall).

A diferencia de las configuraciones básicas donde el kernel de FortiOS reenvía paquetes de forma directa entre dos interfaces físicas en el dominio `root`, cada una de estas cuatro tecnologías introduce demonios dedicados en espacio de usuario (como `sslvpnd` y `wad`), tablas de sesiones segregadas por identificador `vf` (*Virtual Firewall ID*) o rutas L2 enlazadas directamente sin consultar la tabla FIB (*Forwarding Information Base*). Comprender el flujo exacto del paquete, el consumo de memoria y las reglas de firewall asociadas permite evitar cuellos de botella críticos en la CPU y fallos silenciosos de conectividad.

---

## 1. Arquitectura de Plano de Datos y Multi-Tenancy en FortiOS

![SSL-VPN, Explicit Proxy y Multi-Tenancy con VDOMs / Virtual Wire en FortiOS](/illustrations/manuals/fortigate-17-ssl-vpn-explicit-proxy-y-vdoms.svg)

La arquitectura ilustrada muestra cómo un único chasis o máquina virtual FortiGate consolida cuatro planos operativos aislados pero interoperables:

1. **SSL-VPN Daemon (`sslvpnd`) y Portales Segmentados:** El demonio `sslvpnd` escucha conexiones TLS entrantes en el puerto configurado (habitualmente TCP 443 o un puerto dedicado como TCP 10443 para evitar colisiones con la interfaz administrativa HTTPS o VIPs). Una vez validada la identidad contra RADIUS, LDAP, FortiAuthenticator o SAML 2.0 (IdP externo como Entra ID u Okta), el usuario es asignado a un **Portal SSL-VPN** específico según su grupo. En **Web Mode**, `sslvpnd` actúa como proxy inverso HTTP/RDP/SSH/SMB reescribiendo enlaces HTML/JS; en **Tunnel Mode**, encapsula tramas IP dentro de TLS/DTLS y las inyecta en la interfaz virtual `ssl.<vdom>` (por ejemplo, `ssl.root` o `ssl.PROD`).
2. **Explicit Web Proxy y WAD (*WAN Optimization / Web Proxy Daemon*):** Cuando los navegadores de la red interna apuntan explícitamente a la IP de escucha del proxy (por ejemplo, `10.10.20.1:8080` o mediante archivo PAC entregado por WPAD), el kernel desvía las conexiones TCP hacia el demonio `wad`. A diferencia del *Transparent Proxy*, el cliente establece la sesión TCP directamente con FortiGate y envía peticiones HTTP `GET http://...` o `CONNECT host:443 HTTP/1.1` para túneles TLS, permitiendo autenticación de proxy (`407 Proxy Authentication Required`) mediante Kerberos, NTLM o Captive Portal SAML.
3. **Virtual Domains (VDOMs) e Inter-VDOM Links (`vlink`):** Al activar `vdom-mode multi-vdom`, FortiOS separa la configuración global (`config global`: hardware, NTP, SNMP, HA, administración física) de las instancias virtuales independientes (`config vdom`). Cada VDOM posee su propia tabla de rutas, tablas ARP, espacio de direcciones IP superpuestas, políticas de firewall, perfiles UTM y tabla de sesiones identificada por su `vf_id`. La comunicación entre VDOMs nunca cruza interfaces físicas externamente si se emplean **Inter-VDOM Links** (`npu-vlink` acelerado por ASIC o `vdom-link` por software), los cuales crean pares de interfaces virtuales punto a punto (`vlink0` / `vlink1`).
4. **Virtual Wire Pair (VWP):** Un *Virtual Wire Pair* vincula exactamente dos interfaces (físicas o VLANs) en modo transparente Capa 2 puro dentro de un VDOM en modo NAT. Cualquier trama que entra por el puerto A solo puede salir por el puerto B (y viceversa) tras ser inspeccionada por una política explícita de *Virtual Wire Pair Policy* que aplica IPS, Antivirus, Application Control y Web Filtering sin asignar direcciones IP a las interfaces, sin consumir tabla MAC de switch ni participar en Spanning Tree Protocol (STP).

---

## 2. SSL-VPN: Web Mode vs. Tunnel Mode, Split Tunneling y Seguridad

En FortiOS 7.x, SSL-VPN continúa siendo ampliamente utilizado en despliegues heredados o híbridos, aunque Fortinet recomienda migrar progresivamente hacia ZTNA o IPsec IKEv2 debido a la superficie de ataque histórica de los portales expuestos en Internet. Cuando se mantiene SSL-VPN en producción, la ingeniería correcta exige separar estrictamente los modos de operación, reforzar la autenticación multifactor (MFA) y aplicar el principio de mínimo privilegio mediante **Split Tunneling**.

### Mecánica Interna de `sslvpnd` y DTLS

El proceso `sslvpnd` opera en espacio de usuario. Cuando FortiClient inicia una conexión **Tunnel Mode**, negocia primero un canal de control TLS sobre TCP (autenticación, descarga de rutas, asignación de IP del pool `SSLVPN_TUNNEL_ADDR1` e interfaz `ssl.root`). Posteriormente, si `dtls-tunnel` está habilitado en FortiGate y FortiClient, el cliente intenta establecer un túnel **DTLS sobre UDP** en el mismo puerto lógico. El uso de DTLS evita el problema clásico de *TCP-over-TCP meltdown* (donde la retransmisión simultánea de TCP interno y TCP externo colapsa el rendimiento ante pérdidas de paquetes del 1-2%), reduciendo drásticamente la latencia en aplicaciones de voz, VDI y transferencias de archivos grandes.

La evaluación de acceso sigue un orden riguroso:
1. Coincidencia de **Authentication/Portal Mapping** en `config vpn ssl settings`: se evalúan los grupos de usuario de arriba abajo; el primer grupo coincidente define el portal asignado (si ninguno coincide, cae en `default-portal`).
2. Creación de sesión en `ssl.<vdom>` con una IP del `source-ip-pools` configurado en el portal.
3. Evaluación de **Firewall Policies** cuyo `srcintf` sea `ssl.<vdom>`, `srcaddr` incluya el pool de direcciones SSL-VPN y `groups` contenga al grupo de usuarios autenticado. **Sin una política de firewall explícita, el usuario se conecta al túnel pero no puede alcanzar ningún recurso.**

### Comparativa Técnica: SSL-VPN Web Mode vs. Tunnel Mode

| Criterio Técnico | SSL-VPN Web Mode | SSL-VPN Tunnel Mode (FortiClient) |
| :--- | :--- | :--- |
| **Requisito en Endpoint** | Cualquier navegador moderno (Clientless, sin privilegios locales) | Agente FortiClient instalado (crea adaptador virtual PPP/TUN) |
| **Protocolos Soportados** | HTTP/HTTPS, RDP/VNC (HTML5), SSH/Telnet, SMB/CIFS, FTP | Todo el tráfico IP (TCP, UDP, ICMP, RPC, SQL, VoIP, aplicaciones nativas) |
| **Transporte y Rendimiento** | Proxy inverso HTTP en `sslvpnd`; reescritura de URL/DOM pesada en CPU | TLS sobre TCP con negociación automática a **DTLS (UDP)** para alto throughput |
| **Exposición de Red (Superficie)** | Mínima: solo expone marcadores (*bookmarks*) específicos en el portal | Controlada por rutas de *Split Tunneling* y políticas desde `ssl.root` |
| **Postura del Dispositivo (Host Check)** | Limitado (solo navegador, sin inspección profunda de AV/registro OS) | Completo (verificación de dominio, procesos, certificados de máquina, AV) |
| **Riesgo en Aplicaciones Web Complejas** | Alto: aplicaciones SPA con JavaScript dinámico o WebSockets pueden fallar al reescribirse | Nulo: las aplicaciones acceden directamente a su FQDN/IP original sin reescritura |

---

## 3. Explicit Web Proxy y el Motor WAD

El **Explicit Web Proxy** en FortiOS convierte al firewall en un *Secure Web Gateway (SWG)* completo compatible con estándares RFC de proxy HTTP. A diferencia de la inspección basada en flujo o proxy transparente (donde el cliente desconoce la existencia del firewall en medio), en modo explícito el endpoint envía las peticiones deliberadamente hacia la IP y puerto configurados en `config web-proxy explicit`.

### Flujo de Petición HTTP, CONNECT y Autenticación 407

Cuando un navegador abre una página HTTPS (`https://erp.empresa.local/login`) utilizando Explicit Proxy:
1. El cliente abre conexión TCP contra la IP de la interfaz FortiGate donde `set explicit-web-proxy enable` está activo (puerto por defecto `8080`).
2. El cliente envía el método HTTP `CONNECT erp.empresa.local:443 HTTP/1.1` junto con encabezados `Proxy-Connection` y, si aplica, `Proxy-Authorization`.
3. El demonio **WAD** intercepta el socket. Si existe una regla en `config firewall proxy-policy` que requiere identidad y el cliente aún no presenta credenciales válidas, FortiGate responde `HTTP/1.1 407 Proxy Authentication Required` indicando los esquemas aceptados (`Negotiate` para Kerberos, `NTLM`, `Basic` o redirección hacia portal cautivo SAML).
4. Una vez autenticado el usuario, WAD verifica si la `proxy-policy` aplica **SSL Deep Inspection**. Si está activa, WAD termina la sesión TLS del cliente presentando un certificado firmado por la CA interna del FortiGate (con el SNI original `erp.empresa.local`), abre una segunda sesión TLS hacia el servidor destino, inspecciona la carga útil HTTP descifrada mediante Antivirus, DLP, Web Filtering y CASB, y reenvía el contenido.
5. Si las políticas permiten el acceso, FortiGate realiza NAT de salida utilizando la dirección IP de la interfaz WAN saliente o la IP configurada mediante `outgoing-ip` en el perfil de proxy explícito.

### Explicit Web Proxy vs. Transparent Web Proxy

| Característica Operativa | Explicit Web Proxy | Transparent Web Proxy |
| :--- | :--- | :--- |
| **Configuración en el Cliente** | Requiere configuración manual, GPO o archivo **PAC / WPAD** | Cero configuración en el cliente (el tráfico TCP 80/443 es interceptado en ruta) |
| **Soporte de Autenticación Kerberos / NTLM** | **Nativo** mediante cabecera estándar `Proxy-Authorization` (RFC 7235) | No soporta `407 Proxy Auth`; depende de FSSO, autenticación pasiva o Captive Portal |
| **Tipo de Política en FortiOS** | `config firewall proxy-policy` (`proxy explicit-web`) | `config firewall policy` (`inspection-mode proxy`) o `proxy-policy` (`transparent-web`) |
| **Visibilidad del Dominio antes de TLS** | Inmediata en texto claro dentro del `CONNECT host:puerto` | Depende de extraer el campo SNI del paquete TLS *ClientHello* |
| **Uso de Puerto y Encabezado** | Puerto dedicado (ej. TCP 8080 / 3128) | Puertos estándar de destino (TCP 80 / 443) |
| **Escenarios Ideales** | Redes corporativas con Active Directory, entornos sin ruta por defecto a Internet | Redes de invitados, IoT, BYOD o sucursales sin control por GPO |

---

## 4. Multi-Tenancy con VDOMs, Inter-VDOM Links y Virtual Wire Pair

### Arquitectura de VDOMs: Modo Split-Task vs. Multi-VDOM

FortiOS soporta dos modos principales cuando se habilitan dominios virtuales:
- **Multi-VDOM (`multi-vdom`):** Permite crear múltiples VDOMs independientes (ej. `root`, `DMZ-PROD`, `TENANT-A`, `TENANT-B`), cada uno gestionando sus propias interfaces, tablas de enrutamiento y políticas de seguridad. Un VDOM específico (normalmente `root`) se designa como **Management VDOM** encargado de originar tráfico de gestión del sistema: actualizaciones FortiGuard, DNS del sistema, syslog/FortiAnalyzer, NTP y monitoreo SNMP.
- **Split-Task VDOM (`split-vdom`):** Exclusivo para separar el plano de gestión del plano de tráfico de datos en dos VDOMs fijos (`root` para gestión exclusivamente y `FG-traffic` para todo el reenvío y filtrado), útil en entornos con requisitos estrictos de auditoría PCI-DSS para aislar la red OOB de gestión sin gestionar múltiples tenants.

Cuando dos VDOMs necesitan intercambiar tráfico dentro del mismo FortiGate (por ejemplo, un modelo *hub-and-spoke* interno donde `VDOM-WAN` maneja los enlaces BGP/ISP y `VDOM-CORP` aloja la red interna), se utilizan **Inter-VDOM Links**. En equipos FortiGate con procesadores de red **NP6/NP7**, el uso de `npu-vlink` (interfaces `npu0_vlink0` y `npu0_vlink1`) permite que el tráfico entre VDOMs se descargue al ASIC (*hardware offload*) a velocidad de línea, evitando saturar la CPU principal que sí ocurre con los enlaces virtuales de software (`config system vdom-link`).

### Virtual Wire Pair (VWP): Inspección L2 Transparente dentro de un VDOM NAT

Tradicionalmente, para insertar un FortiGate en medio de un enlace troncal existente entre dos switches core o entre un router ISP y un firewall heredado sin renumerar subredes IP, se requería convertir todo el VDOM a **Transparent Mode**. Esto implicaba perder capacidades clave del modo NAT como VIPs, túneles IPsec complejos o SSL-VPN en ese VDOM.

El **Virtual Wire Pair** resuelve esta limitación permitiendo operar **interfaces L2 transparentes dentro de un VDOM en modo NAT/Route**. Su comportamiento técnico es determinista:
- Se emparejan exactamente dos interfaces (ej. `port5` y `port6`).
- Con `set wildcard-vlan enable`, el VWP reenvía todas las tramas etiquetadas 802.1Q preservando intacto el VLAN Tag original sin necesidad de crear subinterfaces VLAN en FortiGate.
- Con `set wildcard-vlan disable`, solo pasan tramas sin etiqueta (o aquellas de las subinterfaces VLAN explícitamente emparejadas).
- La inspección se controla exclusivamente en `config firewall policy` referenciando la pareja (`set srcintf "VWP-CORE"` y `set dstintf "VWP-CORE"` o especificando las interfaces miembro según la versión de FortiOS; en FortiOS 7.x se usan los nombres de las interfaces miembro con el objeto Virtual Wire Pair habilitado en `config system virtual-wire-pair`).

---

## 5. Configuración Avanzada CLI en FortiOS 7.x y Verificación

### Bloque 1: SSL-VPN Endurecido (Tunnel + DTLS, Split Tunneling y Portal Mapping)

```cisco
config vpn ssl web portal
    edit "portal-empleados"
        set tunnel-mode enable
        set web-mode disable
        set ip-pools "SSLVPN_POOL_172_20"
        set split-tunneling enable
        set split-tunneling-routing-address "GRP_SUBREDES_CORP"
        set dns-server1 10.10.10.53
        set dns-suffix "corp.ejemplo.local"
        set host-check av-fw
        set limit-user-logins enable
    next
end

config vpn ssl settings
    set servercert "CERT_VPN_PROD"
    set tunnel-ip-pools "SSLVPN_POOL_172_20"
    set port 10443
    set source-interface "wan1"
    set source-address "all"
    set dtls-tunnel enable
    set tlsv1-0 disable
    set tlsv1-1 disable
    set tlsv1-2 enable
    set tlsv1-3 enable
    set banned-cipher SHA1 RSA static-key
    set default-portal "no-access"
    config authentication-rule
        edit 1
            set groups "GRP_AD_REMOTE_USERS"
            set portal "portal-empleados"
        next
    end
end

config firewall policy
    edit 101
        set name "SSLVPN-TO-CORP-APPS"
        set srcintf "ssl.root"
        set dstintf "port2"
        set action accept
        set srcaddr "SSLVPN_POOL_172_20"
        set dstaddr "GRP_SUBREDES_CORP"
        set schedule "always"
        set service "HTTPS" "SSH" "RDP" "DNS"
        set groups "GRP_AD_REMOTE_USERS"
        set utm-status enable
        set ips-sensor "IPS-STRICT-CORP"
        set logtraffic all
    next
end
```

### Bloque 2: Explicit Web Proxy con Autenticación Active Directory (Kerberos/NTLM) y Proxy-Policy

```cisco
config system interface
    edit "port2"
        set vdom "VDOM-CORP"
        set ip 10.10.20.1 255.255.255.0
        set explicit-web-proxy enable
    next
end

config web-proxy explicit
    set status enable
    set http-incoming-port 8080
    set https-incoming-port 8080
    set strict-guest disable
    set pac-file-server-status enable
    set pac-file-server-port 8081
    set pac-file-name "proxy.pac"
    set pac-file-data "function FindProxyForURL(url, host) { if (isInNet(host, '10.0.0.0', '255.0.0.0')) return 'DIRECT'; return 'PROXY 10.10.20.1:8080'; }"
end

config authentication scheme
    edit "SCHEME-KERB-NTLM"
        set method negotiate ntlm
        set negotiate-ntlm enable
        set kerberos-keytab "KEYTAB_AD_PROXY"
    next
end

config authentication rule
    edit "AUTH-PROXY-CORP"
        set srcintf "port2"
        set srcaddr "NET_LAN_USERS"
        set active-auth-method "SCHEME-KERB-NTLM"
    next
end

config firewall proxy-policy
    edit 1
        set name "EXPLICIT-PROXY-INTERNET"
        set proxy explicit-web
        set srcintf "port2"
        set dstintf "wan1"
        set srcaddr "NET_LAN_USERS"
        set dstaddr "all"
        set service "webproxy"
        set action accept
        set schedule "always"
        set groups "GRP_AD_INTERNET_STD"
        set utm-status enable
        set profile-protocol-options "default"
        set ssl-ssh-profile "deep-inspection"
        set webfilter-profile "WF-CORP-STD"
        set av-profile "AV-PROXY-SCAN"
        set logtraffic all
    next
end
```

### Bloque 3: Habilitación Multi-VDOM, Inter-VDOM Link NPU y Virtual Wire Pair con Comandos `diagnose`

```cisco
config system global
    set vdom-mode multi-vdom
end

config vdom
    edit "VDOM-WAN"
    next
    edit "VDOM-CORP"
    next
end

config global
    config system interface
        edit "npu0_vlink0"
            set vdom "VDOM-WAN"
            set ip 172.31.255.1 255.255.255.252
        next
        edit "npu0_vlink1"
            set vdom "VDOM-CORP"
            set ip 172.31.255.2 255.255.255.252
        next
    end
end

config vdom
    edit "VDOM-CORP"
        config system virtual-wire-pair
            edit "VWP-L2-CORE"
                set member "port5" "port6"
                set wildcard-vlan enable
            next
        end
        config firewall policy
            edit 205
                set name "VWP-L2-INSPECTION"
                set srcintf "port5"
                set dstintf "port6"
                set action accept
                set srcaddr "all"
                set dstaddr "all"
                set schedule "always"
                set service "ALL"
                set utm-status enable
                set ips-sensor "high_security"
                set application-list "default"
                set logtraffic all
            next
        end
    next
end
```

Salidas de diagnóstico y verificación en producción:

```text
FGT-EDGE (global) # get vpn ssl monitor
SSL-VPN Login Users:
 Index   User            Group                Auth Type      Timeout  Auth-Src   From IP         Tunnel IP
 0       j.martinez      GRP_AD_REMOTE_USERS  2(RADIUS-MFA)  28741    10.10.1.5  186.15.42.19    172.20.10.14

FGT-EDGE (VDOM-CORP) # diagnose wad stats worker summary
WAD worker count: 4
Total active client sessions: 412
Total active server sessions: 389
Memory usage (WAD total): 184.2 MB (Conserve mode threshold: 82%)
Kerberos auth success/fail: 1294 / 3

FGT-EDGE (VDOM-CORP) # diagnose sys session list | grep -E "vf=|proto="
session info: proto=6 proto_state=01 duration=45 expire=3598 timeout=3600 flags=00000000 socktype=0 sockport=0 av_idx=0 use=3
hook=pre dir=org act=noop 10.10.20.44:51234->10.10.20.1:8080(0.0.0.0:0)
vf=2 (VDOM-CORP) serial=00a1f82c ...
```

---

## 6. Escenario Práctico Resuelto: Consolidación Multi-Tenant con Acceso Remoto y Proxy

### Contexto Operativo

Una empresa financiera opera un FortiGate 200F en su sede principal con tres requerimientos simultáneos que no pueden mezclarse en un único dominio de enrutamiento:
1. **VDOM-WAN (`vf=0`, `root`):** Concentra los enlaces duales ISP y la red de gestión.
2. **VDOM-CORP (`vf=1`):** Alberga las VLANs internas (`10.10.0.0/16`), recibe teletrabajadores vía **SSL-VPN** (con acceso exclusivo a servidores ERP internos por puerto 10443) y actúa como **Explicit Web Proxy** en el puerto `8080` con autenticación Kerberos contra Active Directory.
3. **VDOM-SWIFT (`vf=2`):** Red aislada de pagos interbancarios que utiliza un enlace punto a punto preexistente entre dos routers de terceros con direccionamiento `/30` inmutable, donde debe insertarse inspección IPS estricta sin re-direccionar IPs.

### Resolución Paso a Paso

1. **Interconexión Segura entre VDOMs:** Se configuró `npu0_vlink0` en `root` (`172.31.255.1/30`) y `npu0_vlink1` en `VDOM-CORP` (`172.31.255.2/30`). En `VDOM-CORP` se definió la ruta estática por defecto `0.0.0.0/0` apuntando a `172.31.255.1`, mientras que `root` recibió rutas específicas de retorno para `10.10.0.0/16` y el pool SSL-VPN `172.20.10.0/24` hacia `172.31.255.2`. El tráfico saliente del Explicit Proxy hacia Internet cruza `npu0_vlink1 -> npu0_vlink0` con descarga por hardware NP6Lite.
2. **Aterrizaje del SSL-VPN en `VDOM-CORP`:** Para evitar exponer el puerto 10443 en el VDOM interno o duplicar IPs públicas, se asignó una interfaz física dedicada de `wan2` (o una subinterfaz VLAN del trunk ISP) directamente a `VDOM-CORP`, vinculando allí el listener `sslvpnd` y el certificado público válido. Se deshabilitó TLS 1.0/1.1 y se activó DTLS + Split Tunneling para que el tráfico de YouTube o Microsoft 365 del empleado no consuma el enlace central.
3. **Inserción de `VDOM-SWIFT` mediante Virtual Wire Pair:** Se crearon las interfaces `port11` y `port12` dentro de `VDOM-SWIFT` agrupadas en un `virtual-wire-pair` llamado `VWP-SWIFT` con `wildcard-vlan disable` y una subinterfaz explícita `VLAN-400`. Las políticas se crearon en ambas direcciones (`port11 -> port12` y `port12 -> port11`) aplicando únicamente el perfil `IPS-BANKING` y registro de logs completo (`logtraffic all`) hacia FortiAnalyzer, logrando visibilidad L7 sin modificar la topología IP de los routers interbancarios.

---

## 7. Errores Comunes y Troubleshooting en Producción

1. **Colisión de puertos entre SSL-VPN, Admin HTTPS y VIPs:**
   - *Síntoma:* El portal SSL-VPN deja de responder o aparece la pantalla de login administrativo del FortiGate al navegar al puerto 443.
   - *Causa raíz:* Tanto `admin-sport` como `ssl-vpn` comparten el puerto TCP 443 en la misma IP de interfaz WAN.
   - *Solución:* Mover el puerto SSL-VPN a `10443` (o dedicar una IP secundaria) y restringir `allowaccess https` en la interfaz WAN mediante `trustedhost` o deshabilitarlo totalmente en interfaces expuestas a Internet.
2. **Fallos de autenticación Kerberos en Explicit Web Proxy (`407 Loop`):**
   - *Síntoma:* El navegador pide credenciales repetidamente (*popup loop*) aunque el equipo esté unido al dominio de Active Directory.
   - *Causa raíz:* El navegador accede al proxy por IP (`10.10.20.1`) en lugar de por FQDN (`proxy.corp.local`), impidiendo solicitar un ticket Kerberos TGS válido para el SPN `HTTP/proxy.corp.local`, o el archivo `keytab` en FortiGate tiene un KVNO desactualizado o desfase horario NTP > 5 minutos.
   - *Diagnóstico:* Ejecutar `diagnose debug application wad -1` junto con `diagnose wad filter src <IP_cliente>` para observar los códigos de error GSSAPI/SPNEGO exactos.
3. **Tráfico bloqueado en Virtual Wire Pair por política unidireccional o falta de ruta:**
   - *Síntoma:* Un ping que cruza el VWP muestra el paquete entrando por `port5` en `diagnose sniffer packet`, pero nunca sale por `port6`.
   - *Causa raíz:* Se olvidó que aunque sea Capa 2, la inspección sigue siendo *stateful*; si las conexiones se inician desde ambos lados, se requieren dos políticas (A->B y B->A). Además, si `wildcard-vlan` está deshabilitado, cualquier trama con tag 802.1Q será descartada silenciosamente antes de llegar al motor de políticas.
4. **Saturación de CPU por uso de `vdom-link` por software en lugar de `npu-vlink`:**
   - *Síntoma:* Alto uso de `softirq` y caída de throughput al mover tráfico entre dos VDOMs que superan 1 Gbps.
   - *Solución:* Migrar los enlaces inter-VDOM a interfaces `npu0_vlink` (disponibles automáticamente en hardware FortiGate con procesadores NP) y verificar mediante `diagnose sys session list` que las sesiones muestran `npu_state` activo (`offloaded`).
5. **Olvidar el parámetro `set vdom` o el contexto de configuración al depurar en CLI:**
   - *Síntoma:* `diagnose sys session list` aparece vacío o `execute ping` falla con `Network is unreachable` tras activar Multi-VDOM.
   - *Solución:* Ingresar explícitamente al VDOM correcto (`config vdom` -> `edit <nombre>`) antes de ejecutar comandos de diagnóstico de sesiones, rutas (`get router info routing-table all`) o pruebas de conectividad.

---

## 8. Checklist de Dominio y Verificación Rápida

- [ ] **SSL-VPN Endurecido:** Puerto dedicado distinto al de administración, TLS 1.2/1.3 exclusivo, `dtls-tunnel` habilitado, MFA obligatorio, *Split Tunneling* activo con objetos de red específicos y política de firewall explícita desde `ssl.<vdom>`.
- [ ] **Explicit Web Proxy Operativo:** Interfaz de escucha habilitada, archivo PAC/WPAD distribuido usando FQDN del proxy para compatibilidad Kerberos, esquema de autenticación vinculado en `config authentication rule` y `proxy-policy` con SSL Deep Inspection.
- [ ] **Aislamiento VDOM Correcto:** Modo `multi-vdom` verificado, *Management VDOM* con conectividad real hacia FortiGuard/NTP/DNS/FortiAnalyzer, e interconexión entre VDOMs implementada sobre `npu-vlink` para aprovechar aceleración ASIC.
- [ ] **Virtual Wire Pair Validado:** Pares de interfaces L2 definidos dentro del VDOM NAT, parámetro `wildcard-vlan` acorde al diseño troncal 802.1Q, y políticas bidireccionales configuradas con perfiles IPS/UTM y logging habilitado.
- [ ] **Monitoreo de Demonios:** Supervisión periódica de memoria de `wad` (`diagnose wad stats`) y sesiones de `sslvpnd` (`get vpn ssl monitor`) para prevenir la entrada en *Conserve Mode*.
