---
title: "FortiGate 08 · Filtrado Web (Web Filtering), Categorías FortiGuard y Static URL Filter"
order: 17
category: "Fortinet FortiGate"
description: "Control de navegación web en FortiOS: categorización FortiGuard en tiempo real, filtros estáticos con expresiones regulares (Regex), DNS Filter y SafeSearch."
readTimeMinutes: 45
---

# Manual Técnico: Filtrado Web (Web Filtering) y DNS Filter en FortiGate

El **Filtrado Web (*Web Filtering*)** y el **Filtrado DNS (*DNS Filter*)** conforman la primera línea de control sobre la navegación corporativa para neutralizar campañas de phishing, descargas desde dominios recién registrados (*Newly Observed Domains*), exfiltración de datos hacia almacenamiento personal, riesgos legales y consumo improductivo de ancho de banda. Sin embargo, configurar un perfil de Web Filter sin comprender su orden estricto de precedencia o sin contemplar protocolos modernos como **TLS 1.3**, **Encrypted Client Hello (ECH)** y **DNS over HTTPS (DoH)** produce brechas silenciosas donde los usuarios sortean las reglas con facilidad o quedan bloqueados ante una caída temporal de conectividad hacia FortiGuard.

En **FortiOS 7.x**, la evaluación de cada petición web sigue un pipeline determinista donde convergen listas locales estáticas, consultas en caché y en tiempo real contra **FortiGuard Web Filtering**, sobrescrituras manuales de categoría (*Web Rating Overrides*), inspección de contenido/archivos y políticas de búsqueda segura (*SafeSearch* y restricciones de YouTube/inquilinos SaaS).

---

## 1. Arquitectura y Orden Exacto de Evaluación de Web Filter y DNS Filter

![Orden exacto de evaluación de Web Filter y DNS Filter con FortiGuard](/illustrations/manuals/fortigate-08-filtrado-web.svg)

A diferencia de la creencia común de que FortiGuard evalúa primero su base de datos en la nube, **FortiGate siempre prioriza la evaluación local determinista antes de consultar recursos externos**. Además, cuando una política integra tanto **DNS Filter** como **Web Filter**, ambos actúan en momentos distintos del ciclo de vida de la conexión:

1. **Capa 0 — Evaluación Temprana en DNS Filter (Antes del Handshake TCP):**
   - Cuando el endpoint consulta `malicioso.example.com` al servidor DNS (UDP/TCP puerto 53), el motor `dnsproxy` intercepta la consulta DNS (o la respuesta).
   - Evalúa primero la lista local estática de dominios (**Static Domain Filter**), luego las categorías de **FortiGuard DNS Filtering** y finalmente la lista de **Botnet C&C Domains / External IP Blocklists**.
   - Si el dominio está bloqueado, FortiGate responde directamente al cliente con **`NXDOMAIN`**, una IP de página de bloqueo (*Redirect Portal IP*) o `0.0.0.0`, abortando el ataque **antes de que exista siquiera un paquete TCP SYN**.

2. **Capa 1 — Static URL Filter (`urlfilter`) en Web Filter:**
   - Una vez resuelto el DNS y establecida la petición HTTP (o capturado el `SNI` / URL descifrada en HTTPS), el perfil de Web Filter evalúa la tabla `urlfilter` en orden de entradas (`Simple`, `Wildcard` o `Regex`).
   - Sus acciones tienen efectos diferenciados críticos:
     - **`Allow`:** Permite la URL en el filtro estático, **pero continúa evaluando** las capas siguientes (FortiGuard Category y Content Filter). *Error clásico de examen y producción: usar `Allow` esperando saltar un bloqueo de categoría FortiGuard.*
     - **`Exempt`:** Omite de inmediato las comprobaciones posteriores de Web Filter (e incluso puede saltar Antivirus si se configura en política), dejando pasar el tráfico limpio hacia ese destino de confianza.
     - **`Block`:** Detiene la conexión inmediatamente y sirve la página de reemplazo sin consultar a FortiGuard.
     - **`Monitor`:** Registra la coincidencia y continúa la evaluación del resto del perfil.

3. **Capa 2 — FortiGuard Category Based Filter (`ftgd-wf`) y Web Rating Overrides:**
   - Si no hubo `Block` ni `Exempt` estático, FortiGate busca la URL/dominio en su **caché local de calificaciones (`webfilter fortiguard cache`)**.
   - Si no está en caché, envía una consulta cifrada hacia los servidores **FortiGuard Anycast (HTTPS TCP/443 o UDP/8888 según configuración)**.
   - Antes de aplicar la acción de categoría, FortiGate verifica si el administrador definió un **Web Rating Override** local (por ejemplo, reasignar un portal proveedor mal clasificado de *Newly Observed Domain* a *Business*).

4. **Capa 3 — Content Filter, SafeSearch, Tenant Control y Script/Java Filters:**
   - Únicamente cuando el contenido viaja en HTTP plano o HTTPS bajo **SSL Deep Inspection**, FortiGate analiza palabras clave prohibidas (*Content Filter*), inyecta parámetros `safe=active` en motores de búsqueda (Google, Bing, Yahoo) o cabeceras HTTP `X-YouTube-Edu-Filter` / `Restrict-Access-To-Tenants` para restringir el acceso a Microsoft 365 o Google Workspace exclusivamente al dominio corporativo.

---

## 2. Tablas de Referencia: Acciones FortiGuard y Modos de Consulta

### Comportamiento Detallado de Acciones en Categorías FortiGuard

| Acción | ¿Permite Acceso? | ¿Genera Log? | Mecánica Interna y Caso de Uso Ideal |
| :--- | :--- | :--- | :--- |
| **`Allow`** | Sí | No (solo log de tráfico de política) | Categorías corporativas confiables (*Information Technology*, *Government*, *Business*) para evitar saturar FortiAnalyzer |
| **`Monitor`** | Sí | **Sí** (Log UTM WebFilter) | Auditoría silenciosa previa a bloqueos (*AI/ML Apps*, *File Sharing*, *Streaming*) durante fases de análisis de impacto |
| **`Block`** | No | **Sí** | Categorías críticas de seguridad (*Malicious Websites*, *Phishing*, *Spam URLs*, *Proxy Avoidance*) y prohibiciones legales |
| **`Warning`** | Condicional (tras clic) | **Sí** (registra aceptación del usuario) | Sitios de riesgo moderado o uso personal tolerado: muestra advertencia con botón *Continue* válido durante un tiempo configurable (ej. `5 min`) |
| **`Authenticate`** | Condicional (tras login) | **Sí** | Exige credenciales de un grupo autorizado (ej. `GRP_MARKETING`) antes de desbloquear *Social Networking* durante un intervalo temporal |

### Comparativa entre Static URL Filter (`Wildcard` vs `Regex`) y `Web Rating Overrides`

| Mecanismo | Ámbito de Coincidencia | Dependencia de SSL Inspection | Ventajas y Riesgos Operativos |
| :--- | :--- | :--- | :--- |
| **Static URL (`Simple` / `Wildcard`)** | Coincide con dominio (`*.empresa.local`) o ruta (`dominio.com/admin/*`) | Con *Certificate Inspection* solo evalúa dominio; con *Deep Inspection* evalúa rutas exactas | Rápido y legible. **Cuidado:** usar `Allow` no salta bloqueos de categoría FortiGuard; se debe usar **`Exempt`** para excepciones totales |
| **Static URL (`Regex`)** | Expresiones regulares POSIX sobre URL completa | Requiere *Deep Inspection* si el patrón apunta a extensiones o parámetros tras el `/` | Potente para bloquear descargas (`.*\.(exe|ps1|bat)$`), pero expresiones mal escritas (`.*`) causan alto consumo de CPU |
| **Web Rating Override** | Reclasifica un dominio a otra categoría (o subcategoría personalizada `Local Category`) | Funciona con *Certificate Inspection* y *Deep Inspection* | Método **más limpio y auditable** para excepciones puntuales, pues mantiene activas las demás capas (AV/IPS/Content Filter) |

---

## 3. El Desafío Moderno: DoH (DNS over HTTPS), ECH y Resiliencia FortiGuard

En redes actuales, Firefox, Chrome y Edge activan por defecto **DNS over HTTPS (DoH)** hacia `dns.google` o `cloudflare-dns.com` (`1.1.1.1`) sobre TCP/443. Si un usuario utiliza DoH, el **DNS Filter** en puerto UDP/53 nunca ve las consultas DNS. Para cerrarlo de forma íntegra:
1. Bloquea las aplicaciones **`DNS.Over.HTTPS`** y **`DNS.Over.TLS`** en el perfil de **Application Control**, o bloquea la categoría FortiGuard **DNS-over-HTTPS** en Web Filter.
2. Intercepta todo tráfico UDP/TCP 53 saliente hacia Internet permitiendo únicamente consultas DNS hacia los controladores de dominio internos o hacia la interfaz DNS del propio FortiGate (`DNS Redirect` / política explícita).

Asimismo, configura sabiamente la tolerancia a fallos de FortiGuard:
- **`set options error-allow` (`Allow websites when a rating error occurs`):** Si un corte de proveedor o regla intermedia bloquea la comunicación contra los servidores FortiGuard, FortiGate permite la navegación para no paralizar la empresa. En entornos militares o de máxima criticidad, desactivar `error-allow` prioriza bloquear toda navegación sin calificación antes que asumir un riesgo desconocido.

---

## 4. Configuración Completa en FortiOS CLI (Web Filter, Overrides, DNS Filter y Política)

```fortigate
# 1. Crear lista estática URL Filter (Exempt para intranet, Block por Regex para scripts)
config webfilter urlfilter
    edit 1
        set name "URLFILTER_CORP_STRICT"
        config entries
            edit 1
                set url "*.intranet.empresa.local"
                set type wildcard
                set action exempt
                set status enable
            next
            edit 2
                set url "*.weTransfer.com"
                set type wildcard
                set action block
                set status enable
            next
            edit 3
                set url "(.*)\\.(exe|bat|ps1|vbs|hta)(\\?.*)?$"
                set type regex
                set action block
                set status enable
            next
        end
    next
end

# 2. Definir Web Rating Override para proveedor legitimo mal categorizado
config webfilter ftgd-local-cat
    edit "CORP_APPROVED_SAAS"
        set id 140
    next
end

config webfilter ftgd-local-rating
    edit "portal.proveedor-logistico.com"
        set rating 140
    next
end

# 3. Perfil Web Filter completo: categorias, Warning con timeout, SafeSearch y error-allow
# Categorias: 26=Malicious, 61=Phishing, 59=Proxy Avoidance, 86=Spam, 37=Social Networking, 25=Streaming
config webfilter profile
    edit "WF_CORP_STANDARD"
        set comment "Proteccion seguridad estricta, Warning en RRSS y SafeSearch"
        set feature-set proxy
        config web
            set urlfilter-table 1
            set safe-search url
            set youtube-restrict strict
            set log-search enable
        end
        config ftgd-wf
            set options error-allow
            config filters
                edit 1
                    set category 26
                    set action block
                next
                edit 2
                    set category 61
                    set action block
                next
                edit 3
                    set category 59
                    set action block
                next
                edit 4
                    set category 86
                    set action block
                next
                edit 5
                    set category 37
                    set action warning
                    set warn-duration 10m
                next
                edit 6
                    set category 25
                    set action monitor
                next
                edit 7
                    set category 140
                    set action allow
                next
            end
        end
        set log-all-url enable
        set web-content-log enable
        set web-filter-cookie-log enable
    next
end

# 4. Perfil DNS Filter complementario con bloqueo de Botnet C2 y SafeSearch DNS
config dnsfilter profile
    edit "DNS_CORP_PROTECT"
        set comment "Bloqueo temprano de Malicious, Phishing, Newly Observed Domains y Botnets"
        config ftgd-dns
            config filters
                edit 1
                    set category 26
                    set action block
                next
                edit 2
                    set category 61
                    set action block
                next
                edit 3
                    set category 88
                    set action block
                next
            end
        end
        set block-botnet enable
        set safe-search enable
        set log-all-domain enable
    next
end

# 5. Politicas en orden: DNS hacia AD/Internet con DNS Filter + Navegacion Web con Web Filter
config firewall policy
    edit 14
        set name "LAN_TO_DNS_FILTERED"
        set srcintf "port2"
        set dstintf "port1"
        set action accept
        set srcaddr "LAN_CORP"
        set dstaddr "all"
        set schedule "always"
        set service "DNS"
        set utm-status enable
        set dnsfilter-profile "DNS_CORP_PROTECT"
        set logtraffic all
        set nat enable
    next
    edit 15
        set name "LAN_WEB_FILTERED"
        set srcintf "port2"
        set dstintf "port1"
        set action accept
        set srcaddr "LAN_CORP"
        set dstaddr "all"
        set schedule "always"
        set service "HTTP" "HTTPS"
        set inspection-mode proxy
        set utm-status enable
        set ssl-ssh-profile "DEEP_INSPECTION_CORP"
        set webfilter-profile "WF_CORP_STANDARD"
        set application-list "APP_BLOCK_DOH_QUIC"
        set logtraffic all
        set nat enable
    next
end
```

---

## 5. Escenario Práctico Resuelto: Excepción Segura de un Portal sin Abrir Riesgos

Un departamento comercial necesita acceder a `https://subidas.partner-externo.net/portal/login`, pero al intentar entrar recibe la página de bloqueo con categoría **Newly Observed Domain (`88`)**. El técnico junior sugiere añadir `*.partner-externo.net` en el **Static URL Filter** con acción **`Allow`** o **`Exempt`**, pero el arquitecto senior detecta dos problemas:
1. Si usa `Allow` en `urlfilter`, FortiGate seguirá evaluando las categorías FortiGuard y **seguirá bloqueando** el sitio como categoría `88`.
2. Si usa `Exempt`, el sitio saltará todo el filtrado web (incluyendo bloqueo de descargas peligrosas por Regex).

### Solución Correcta Aplicada
Se crea una categoría local `CORP_APPROVED_SAAS` (ID `140`) con acción `allow` y se registra un **Web Rating Override** específico para `subidas.partner-externo.net` apuntando a la categoría `140`. Así:
- El dominio queda autorizado de forma inmediata y auditable en logs sin esperar 48 horas a que FortiGuard reclasifique el dominio nuevo.
- Las reglas Regex de bloqueo de ejecutables (`.exe`, `.ps1`) y el perfil Antivirus / Deep Inspection **siguen protegiendo cualquier descarga** procedente de ese portal externo.

---

## 6. Comandos de Verificación y Salidas Reales de Diagnóstico

```fortigate
# 1. Verificar conectividad, protocolo (HTTPS Anycast) y latencia hacia FortiGuard Web Filtering
FGT-CORE-01 # diagnose debug rating

Locale       : english

Service      : Web-filter
Status       : Enable
License      : Contract

Num. of servers : 1
Protocol        : https
Port            : 443
Anycast         : Enable
Default servers : Included

-=- Server List (Mon Dec 08 06:30:14 2026) -=-

IP               Weight   RTT    Flags   TZ   FortiGuard-requests  Curr Lost  Total Lost
173.243.140.16   10       18     DI      0    48219                0          0

# 2. Consultar cómo está clasificado un dominio específico en la caché local FortiGuard
FGT-CORE-01 # diagnose webfilter fortiguard cache dump | grep -i "openai"
url: openai.com, cat: 52 (Information Technology), ttl: 3412s

# 3. Ver estadísticas de peticiones, hits de caché y errores de calificación
FGT-CORE-01 # diagnose webfilter fortiguard statistics list
Cache hits:         441902
Cache misses:        40288
Rating requests:     40288
Rating errors:           0

# 4. Depurar en tiempo real por qué una URL exacta fue bloqueada o permitida
FGT-CORE-01 # diagnose debug reset
FGT-CORE-01 # diagnose debug application urlfilter -1
FGT-CORE-01 # diagnose debug enable
```

---

## Errores comunes y troubleshooting en producción

1. **Bloqueo total de navegación con mensaje `Web Page Blocked — Rating Error`:**
   - **Causa:** Expiró la licencia FortiGuard Web Filtering, el firewall perdió salida hacia `TCP 443` Anycast (`service.fortiguard.net`) o DNS interno falló al resolver FortiGuard, y `error-allow` está deshabilitado.
   - **Solución:** Verificar con `diagnose debug rating` (revisar `License: Contract` y `Curr Lost`). Si existe fallo de conectividad temporal hacia FortiGuard, habilitar temporalmente `set options error-allow` mientras se corrige el enlace o DNS del FortiGate (`config system dns`).
2. **Reglas `urlfilter` con rutas (`/descargas/`, `.exe$`) nunca bloquean sobre HTTPS:**
   - **Causa:** La política usa `certificate-inspection`, por lo que FortiGate únicamente conoce el `SNI` (`ejemplo.com`) y jamás observa la ruta posterior al `/`.
   - **Solución:** Habilitar `deep-inspection` en la política para descubrir rutas y cadenas de consulta completas.
3. **Un sitio agregado con `action allow` en Static URL Filter sigue bloqueado:**
   - **Causa:** Confusión entre `Allow` (permite pasar al siguiente paso del pipeline, donde FortiGuard lo bloquea) y **`Exempt`** (salta el resto del filtro web), o falta de un **Web Rating Override**.
   - **Solución:** Utilizar **Web Rating Override** para reclasificar el dominio limpiamente, o cambiar a `exempt` si realmente se desea omitir el filtro completo.
4. **Los usuarios evaden el filtro de YouTube o categorías bloqueadas desde Chrome/Edge:**
   - **Causa:** Los navegadores utilizan **QUIC (UDP/443)** y/o **DNS over HTTPS (DoH)**, burlando las políticas TCP/443 y UDP/53 tradicionales.
   - **Solución:** Bloquear `QUIC` y `DNS.Over.HTTPS` en Application Control (o habilitar `set quic inspect` en `ssl-ssh-profile`) y restringir salidas UDP/53 directas hacia resolvers públicos (`8.8.8.8`, `1.1.1.1`).

---

## Checklist de dominio y verificación rápida

- [ ] Confirmar el orden de evaluación: `DNS Filter` → `Static URL Filter` (`Block`/`Exempt`) → `FortiGuard Category / Rating Override` → `Content Filter / SafeSearch`.
- [ ] Verificar en `diagnose debug rating` que el estado es `Enable`, `License: Contract` y `Total Lost` cercano a cero.
- [ ] Decidir conscientemente entre `set options error-allow` (disponibilidad ante caída FortiGuard) o denegación estricta según criticidad del segmento.
- [ ] Usar **Web Rating Overrides** en lugar de `Exempt` masivos para mantener protección de archivos y rutas en dominios excepcionados.
- [ ] Combinar **Web Filter** con **DNS Filter** y bloqueo de **DoH / QUIC** para cerrar técnicas modernas de evasión en navegadores.
- [ ] Activar `set log-all-url enable` únicamente si el dimensionamiento de FortiAnalyzer/disco lo soporta, o loguear al menos bloqueos, advertencias y categorías `Monitor`.
