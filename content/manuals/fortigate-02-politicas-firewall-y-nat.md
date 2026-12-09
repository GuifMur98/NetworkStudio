---
title: "FortiGate 02 · Políticas de Firewall y NAT (SNAT / DNAT / VIP)"
order: 11
category: "Fortinet FortiGate"
description: "Configuración profesional de Firewall Policies en FortiOS 7.x, objetos de dirección, servicios, Source NAT (Overload/IP Pool) y Destination NAT con Virtual IPs (VIP)."
readTimeMinutes: 45
---

# Manual Técnico: Políticas de Firewall, Objetos y NAT en FortiGate

En cualquier arquitectura perimetral basada en **FortiOS 7.x**, la política de firewall (*Firewall Policy*) y el motor de traducción de direcciones de red (**SNAT y DNAT**) determinan tanto la postura de seguridad como la alcanzabilidad real de los servicios internos hacia y desde Internet. Un error mínimo en el orden de evaluación entre **Virtual IP (DNAT)**, el lookup de enrutamiento **FIB** y las reglas **Top-Down** provoca caídas silenciosas, sesiones asimétricas o fugas inadvertidas de tráfico sin traducir.

Este manual explica con rigor de ingeniería el pipeline completo de evaluación de sesiones en FortiGate, el diseño de objetos tipados (`ipmask`, `fqdn`, `geography`), los cuatro modos oficiales de **IP Pool** para Source NAT (incluyendo escenarios CGNAT), la publicación segura de servidores DMZ mediante **VIP** con *Port Forwarding*, la comparativa entre **Policy NAT** y **Central SNAT**, y la inspección avanzada de tablas `iprope` y `sys session`.

---

## 1. Pipeline de Evaluación de Paquetes, DNAT Temprano y Orden Top-Down

![Evaluación de políticas de firewall, SNAT con IP Pool y DNAT Virtual IP en FortiOS](/illustrations/manuals/fortigate-02-politicas-firewall-y-nat.svg)

Cuando un primer paquete llega a una interfaz de FortiGate para establecer una nueva sesión (*Slow Path*), el kernel ejecuta una secuencia estricta e inalterable de operaciones. Comprender este orden exacto resuelve el 90% de los errores de diseño en exámenes FCP/NSE4 y entornos productivos:

1. **Validación L2/L3 y estado de interfaz:** Verifica checksums de cabecera IP/TCP/UDP y comprueba si existe ya una sesión activa en la tabla de sesiones del firewall.
2. **Evaluación temprana de DNAT (Virtual IP / VIP):** Antes de buscar la ruta saliente final y antes de evaluar `config firewall policy`, FortiOS compara la IP destino del paquete con la tabla de objetos VIP configurados para esa interfaz entrante. Si coincide, traduce inmediatamente la IP destino pública a la IP privada real (`mappedip`) —y el puerto si hay *Port Forwarding*— para saber hacia qué zona/interfaz interna deberá enrutarlo.
3. **Búsqueda de Enrutamiento (FIB) y Chequeo RPF:** Con la IP destino ya traducida (si aplicó VIP), consulta la FIB para determinar la interfaz de salida (`dstintf`) y valida mediante **RPF** que exista ruta hacia la IP origen por la interfaz entrante (`srcintf`).
4. **Evaluación Top-Down de `config firewall policy`:** Recorre secuencialmente las políticas que coinciden con el par `(srcintf, dstintf)` desde la posición superior hacia abajo y aplica la **primera coincidencia (`First Match`)**. En la regla `dstaddr`, si hubo DNAT previo mediante VIP, la política debe referenciar el objeto VIP (no la IP pública ni la IP privada suelta, salvo configuración específica de `match-vip` en políticas *deny*). Si ninguna política coincide, cae en **Implicit Deny (`policy 0`)**.
5. **Inspección de Seguridad (UTM) y SNAT Final:** Si la acción es `accept`, aplica los perfiles de inspección (`IPS`, `Antivirus`, `Web Filter`, `Application Control`, `SSL Inspection`) y finalmente ejecuta **Source NAT (`SNAT`)** modificando la IP origen según la IP de la interfaz saliente o el **IP Pool** configurado, registrando la sesión bidireccional en memoria y descargándola al chip NP6/NP7 si es elegible.

| Principio Arquitectónico | Comportamiento Interno en FortiOS 7.x | Impacto Operativo |
| :--- | :--- | :--- |
| **Reglas específicas arriba** | Evaluación estricta *First Match* de arriba hacia abajo | Las reglas por host, usuario, aplicación o VIP deben colocarse encima de reglas amplias `LAN -> WAN all` |
| **Tabla de Sesiones Stateful** | Una vez creada la sesión en `diagnose sys session list`, los paquetes posteriores y de retorno no reevalúan todas las políticas | Si editas o creas una regla restrictiva (`deny`), el tráfico de sesiones ya abiertas puede continuar hasta limpiar la sesión o si está activo `policy-change` |
| **Policy NAT vs Central SNAT** | Por defecto se configura NAT dentro de cada política (`set nat enable`) | **Central SNAT** (`set central-nat enable` en `system settings`) separa las reglas de traducción en `config firewall central-snat-map` al estilo Cisco ASA/Palo Alto; exige migrar las políticas existentes |

---

## 2. Objetos de Dirección, FQDN, Geografía y Grupos

Utilizar subredes literales dispersas dificulta la auditoría y multiplica errores humanos. FortiOS permite tipar objetos reutilizables y agruparlos lógicamente. Los objetos **`fqdn`** resuelven periódicamente registros DNS (respetando el TTL o `cache-ttl`) e inyectan dinámicamente todas las IPs devueltas en la tabla interna del kernel, mientras los objetos **`geography`** consultan la base de datos GeoIP integrada de FortiGuard.

```fortigate
config firewall address
    edit "LAN_CORP_192.168.10.0"
        set type ipmask
        set subnet 192.168.10.0 255.255.255.0
        set comment "Subred principal de usuarios corporativos"
    next
    edit "SRV_WEB_DMZ"
        set type ipmask
        set subnet 172.16.50.10 255.255.255.255
    next
    edit "FQDN_GITHUB"
        set type fqdn
        set fqdn "github.com"
        set comment "Resuelto dinamicamente por FortiGate DNS"
    next
    edit "GEO_MX"
        set type geography
        set country "MX"
    next
end

config firewall addrgrp
    edit "GRP_SERVIDORES_DMZ"
        set member "SRV_WEB_DMZ"
    next
end
```

Para comprobar en tiempo real qué direcciones IP ha resuelto y cacheado el kernel para un objeto FQDN, se utiliza `diagnose firewall fqdn list-all`:
```text
$ diagnose firewall fqdn list-all | grep -A 5 github.com
github.com: ID(42) ADDR(140.82.121.4)
  ip list: (1 ips)
    140.82.121.4
  cache ttl: 60s
```

---

## 3. Source NAT (SNAT): Salida por Interfaz vs IP Pools y Modos CGNAT

Cuando una política habilita `set nat enable` sin especificar un pool, FortiOS aplica **Outgoing Interface Address (PAT/Overload)** usando la IP primaria configurada en `dstintf`. Sin embargo, en empresas con múltiples servicios o proveedores, se requiere desacoplar la IP pública de salida: por ejemplo, asignar una IP pública distinta para navegación de invitados, otra exclusiva para un servidor SMTP (evitando que el tráfico de usuarios manche su reputación en listas negras RBL) o distribuir miles de usuarios tras un rango `/28` mediante **IP Pools**.

| Modo de IP Pool | Mecanismo de Traducción | Escenario Recomendado |
| :--- | :--- | :--- |
| **`overload`** (Predeterminado) | Muchos a Uno o Muchos a Pocos con PAT (*Port Address Translation*) | Navegación general de estaciones y usuarios tras 1 o varias IPs públicas |
| **`one-to-one`** | Mapeo estático/dinámico 1:1 de IP privada a IP pública completa sin PAT | Servidores internos o protocolos incompatibles con PAT que requieren su propia IP pública exclusiva |
| **`fixed-port-range`** | Asigna determinísticamente un subconjunto fijo de puertos TCP/UDP por cada IP privada del rango origen | Operadores ISP / Carrier-Grade NAT (**CGNAT**) que necesitan trazabilidad legal por cálculo sin almacenar logs masivos de cada sesión |
| **`port-block-allocation`** | Asigna dinámicamente bloques de puertos (ej. bloques de `128` puertos) bajo demanda a cada cliente | Escalado optimizado en entornos CGNAT/Campus con alta densidad de usuarios y puertos efímeros controlados |

```fortigate
# Pool público dedicado para tráfico corporativo saliente
config firewall ippool
    edit "POOL_WAN_CORP"
        set type overload
        set startip 203.0.113.10
        set endip 203.0.113.14
        set arp-reply enable
        set comments "Rango publico corporativo separado de invitados"
    next
end

# Política de salida usando explícitamente el IP Pool
config firewall policy
    edit 1
        set name "LAN_TO_WAN_INTERNET"
        set srcintf "port2"
        set dstintf "port1"
        set action accept
        set srcaddr "LAN_CORP_192.168.10.0"
        set dstaddr "all"
        set schedule "always"
        set service "HTTP" "HTTPS" "DNS"
        set logtraffic all
        set nat enable
        set ippool enable
        set poolname "POOL_WAN_CORP"
    next
end
```

---

## 4. Destination NAT (DNAT) y Virtual IPs (VIP) hacia DMZ

Para publicar un servidor web interno alojado en DMZ (`172.16.50.10`) escuchando en el puerto interno `8443/tcp` a través de la dirección pública `203.0.113.20:443`, se define un objeto **`config firewall vip`** con *Port Forwarding* y luego se referencia dicho objeto como destino (`dstaddr`) en la política entrante `WAN -> DMZ`.

Un detalle fundamental es `set arp-reply enable` (activo por defecto): permite al FortiGate responder solicitudes ARP de los routers vecinos del ISP para la IP `203.0.113.20` incluso cuando esa IP no está configurada directamente sobre `port1`.

```fortigate
config firewall vip
    edit "VIP_WEB_DMZ"
        set extip 203.0.113.20
        set mappedip "172.16.50.10"
        set extintf "port1"
        set portforward enable
        set protocol tcp
        set extport 443
        set mappedport 8443
        set arp-reply enable
    next
end

config firewall policy
    edit 2
        set name "WAN_TO_DMZ_WEB"
        set srcintf "port1"
        set dstintf "port3"
        set action accept
        set srcaddr "all"
        set dstaddr "VIP_WEB_DMZ"
        set schedule "always"
        set service "HTTPS" "TCP_8443"
        set logtraffic all
        set nat disable
    next
end
```

> **Matiz crítico de arquitectura (SNAT en políticas VIP):** En la política `WAN -> DMZ`, **mantén `set nat disable`**. Si activas `set nat enable` en esa regla entrante, FortiGate además traducirá la IP origen del visitante externo a la IP de la interfaz DMZ del firewall (`172.16.50.1`). Como consecuencia, todos los accesos externos aparecerán en los logs de Nginx/Apache como provenientes del firewall, destruyendo la visibilidad forense e invalidando listas de control por IP en la aplicación. Solo debe activarse SNAT en una política VIP en escenarios de **Hairpin NAT** (cuando un cliente en la misma subred que el servidor accede mediante la IP pública de la VIP, evitando tráfico asimétrico).

---

## 5. Caso Práctico Resuelto: Publicación de Portal Interno con Acceso Hairpin desde LAN

**Escenario:** La empresa ha publicado su portal CRM (`172.16.50.10:8443`) mediante `VIP_WEB_DMZ` (`203.0.113.20:443`) sobre `port1` (`WAN`). Los clientes en Internet acceden correctamente, pero los empleados conectados a la LAN (`port2`, `192.168.10.0/24`) que apuntan al dominio público (`crm.empresa.com -> 203.0.113.20`) reciben *timeout*.

**Causa raíz:** La VIP se definió con `set extintf "port1"`. Cuando un usuario LAN envía tráfico hacia `203.0.113.20`, el paquete ingresa por `port2`, no por `port1`, por lo que la VIP vinculada exclusivamente a `port1` no coincide; el paquete intenta salir hacia Internet por `port1` y regresa asimétricamente o es descartado por el ISP.

**Solución técnica limpia (Split-DNS o VIP Multi-interfaz):**
1. Si no es posible usar *Split-Horizon DNS* (que resuelva `crm.empresa.com` directamente a `172.16.50.10` dentro de la LAN), edita la VIP cambiando `set extintf "any"` para que responda tanto en `port1` como en `port2`.
2. Crea la política de firewall `LAN -> DMZ` (`port2` -> `port3`) con `dstaddr "VIP_WEB_DMZ"` y `nat disable` (porque están en subredes diferentes: `192.168.10.0/24` y `172.16.50.0/24`, el retorno pasa obligatoriamente por el FortiGate).
3. Verifica en tiempo real la doble traducción / sesión con `diagnose sys session list`.

---

## 6. Verificación de Tablas `iprope`, Sesiones y Troubleshooting en Producción

```fortigate
# 1. Consultar contadores de paquetes/bytes por política e inspeccionar árbol iprope en kernel
get firewall policy
diagnose firewall iprope list 100004
diagnose firewall iprope show 100004 2

# 2. Filtrar sesiones activas hacia el servidor DMZ y observar SNAT/DNAT reales
diagnose sys session filter clear
diagnose sys session filter dst 172.16.50.10
diagnose sys session list

# 3. Limpiar sesiones específicas cacheadas tras cambiar una regla o VIP
diagnose sys session clear
```

**Salida real comentada de `diagnose sys session list` (observa el `hook=pre` para DNAT y `policy_id=2`):**
```text
session info: proto=6 proto_state=01 duration=18 expire=3582 timeout=3600 flags=00000000
sockflag=00000000 sockport=0 av_idx=0 use=3
origin-shaper= reply-shaper= per_ip_shaper=
class_id=0 ha_id=0 policy_dir=0 tunnel=/ vlan_cos=0/255
state=may_dirty ndr npu_state=00000000
statistic(bytes/packets/allow_err): org=1480/12/1 reply=4210/10/1 tuples=2
orgin->sink: org pre->post, reply pre->post dev=3->5/5->3 gwy=172.16.50.10/198.51.100.45
hook=pre dir=org act=dnat 198.51.100.45:54312->203.0.113.20:443(172.16.50.10:8443)
hook=post dir=reply act=snat 172.16.50.10:8443->198.51.100.45:54312(203.0.113.20:443)
misc=0 policy_id=2 auth_info=0 chk_client_info=0 vd=0
```

---

## Errores Comunes y Troubleshooting en Producción

1. **La VIP fue creada pero el servidor sigue inaccesible desde Internet:** Crear `config firewall vip` únicamente define el mapeo de traducción, no autoriza el paso de tráfico. **Solución:** Confirmar que existe una política `accept` (`WAN -> DMZ`) con `dstaddr` apuntando a la VIP y que `extintf` coincide con la interfaz WAN entrante (o `any`).
2. **Cambiar una política de `accept` a `deny` y notar que el tráfico antiguo no se corta:** Las sesiones ya establecidas permanecen en la tabla de sesiones del kernel hasta expirar su *idle timeout*. **Solución:** Filtrar con `diagnose sys session filter ...` y limpiar las sesiones obsoletas con `diagnose sys session clear` (nunca ejecutes `clear` sin filtro en producción a menos que desees reiniciar todas las sesiones del firewall).
3. **Confusión de servicio cuando una VIP hace *Port Forwarding* (`443 -> 8443`):** Según la configuración de la versión FortiOS y opciones de inspección, el campo `service` evalúa el puerto post-DNAT (`8443`) o requiere incluir el objeto de servicio correspondiente al puerto mapeado. **Solución:** Verificar con `diagnose debug flow` qué `policy_id` rechaza el paquete y añadir el servicio `TCP_8443` si aplica.
4. **Agotamiento de puertos en IP Pool `overload` con una sola IP:** Una sola IP pública dispone de ~64,000 puertos efímeros por destino; en redes con miles de usuarios detrás de proxies o aplicaciones P2P puede producirse `SNAT port exhaustion`. **Solución:** Añadir múltiples IPs al rango del IP Pool o activar `preserve-session-route` / `port-block-allocation`.

---

## Checklist de Dominio y Verificación Rápida

- [ ] Explicas por qué la traducción DNAT de una VIP ocurre *antes* de la búsqueda final de rutas y de la evaluación de políticas.
- [ ] Creas objetos tipados (`ipmask`, `fqdn`, `geography`) y verificas la resolución dinámica de `fqdn` con `diagnose firewall fqdn list-all`.
- [ ] Diferencias los cuatro modos de `ippool` (`overload`, `one-to-one`, `fixed-port-range`, `port-block-allocation`) y cuándo aplicar cada uno.
- [ ] Publicas servicios DMZ mediante `config firewall vip` con *Port Forwarding* manteniendo `nat disable` en la política `WAN -> DMZ` para preservar la IP real del cliente.
- [ ] Filtras e interpretas `diagnose sys session list` leyendo los campos `hook=pre act=dnat`, `hook=post act=snat` y `policy_id`.
