---
title: "FortiGate 05 · Inicio de Sesión Único con FSSO (Fortinet Single Sign-On)"
order: 14
category: "Fortinet FortiGate"
description: "Implementación de autenticación transparente FSSO con Active Directory: Collector Agent, Polling Mode vs DC Agent, filtros de grupos y monitoreo en tiempo real."
readTimeMinutes: 45
---

# Manual Técnico: Inicio de Sesión Único (FSSO) en FortiGate

En redes corporativas gobernadas por Microsoft Active Directory, obligar a cientos o miles de empleados a autenticarse cada mañana en un portal cautivo HTTP/HTTPS degrada la experiencia de usuario, rompe aplicaciones automatizadas en segundo plano y genera tickets innecesarios en mesa de ayuda. **FSSO (Fortinet Single Sign-On)** resuelve este desafío mediante **autenticación pasiva transparente**: el firewall no solicita credenciales directamente al usuario final ni intercepta contraseñas, sino que aprende en tiempo real la tupla `Usuario + Grupos de Seguridad AD + Estación + Dirección IP` a partir de los eventos de inicio de sesión registrados en los controladores de dominio (DC) y la inyecta en su tabla interna de sesiones activas.

Desde el punto de vista arquitectónico (alineado con los estándares FCP / NSE4 de Fortinet), FSSO permite aplicar políticas de firewall basadas en identidad (*Identity-Based Policies*), perfiles diferenciados de Web Filtering, Application Control, SSL Deep Inspection y cuotas de ancho de banda por departamento sin fricción operativa. Sin embargo, FSSO depende estrechamente de la salud de DNS, de los registros de auditoría de Windows, de la sincronización LDAP/LDAPS y del control estricto de temporizadores para evitar suplantaciones accidentales o sesiones huérfanas tras cambios DHCP o desconexiones VPN.

---

## 1. Arquitectura de FSSO y Flujo Componente por Componente

![Arquitectura FSSO: Active Directory DC Agent frente a Polling Mode hacia FortiGate](/illustrations/manuals/fortigate-05-fsso-single-sign-on.svg)

El ecosistema FSSO clásico en entornos *on-premise* involucra cuatro componentes lógicos claramente delimitados que colaboran entre la red de estaciones cliente y el plano de control del FortiGate:

1. **Estación Cliente (Windows / macOS unido al dominio):** Cuando el usuario `jdoe` inicia sesión interactiva o desbloquea su equipo, el sistema operativo ejecuta la autenticación Kerberos (TGT/TGS) o NTLM contra un Controlador de Dominio disponible. El cliente no instala ningún agente FSSO específico (salvo en entornos Terminal Server / Citrix donde se añade el TS Agent).
2. **Controladores de Dominio (Domain Controllers - AD):** Cada DC valida las credenciales y registra el evento de auditoría correspondiente en el *Security Event Log* (`Event ID 4624` para Logon exitoso, `4768` para solicitud TGT Kerberos y `4769` para ticket de servicio TGS). Dependiendo del modo elegido, el DC notifica activamente mediante una DLL o espera a ser consultado remotamente.
3. **FSSO Collector Agent (Servidor miembro Windows):** Es el cerebro intermediario del despliegue. Recibe las notificaciones de los DCs (o los sondea activamente), resuelve el nombre NetBIOS/FQDN de la estación a su dirección IPv4/IPv6 mediante DNS corporativo, consulta los grupos de pertenencia del usuario en Active Directory vía LDAP/LDAPS, aplica filtros de inclusión/exclusión (*Group Filter* e *Ignore Users*) y mantiene la base de datos autoritativa de sesiones activas.
4. **Demonio `authd` en FortiGate:** Es el proceso encargado de la autenticación en FortiOS. Establece un socket TCP persistente hacia el Collector Agent en el puerto **8000/tcp** (protegido por contraseña compartida preestablecida o TLS en configuraciones endurecidas), recibe las actualizaciones incrementales de inicio/cierre de sesión y puebla la tabla `FSSO Logon List` que consultan las políticas de firewall en tiempo de evaluación de paquetes.

### Comparativa Oficial de Modos de Despliegue FSSO

| Modo de Despliegue | Mecanismo de Detección | Puertos y Protocolos Críticos | Ventajas Operativas | Limitaciones y Cuándo Evitarlo |
| :--- | :--- | :--- | :--- | :--- |
| **DC Agent Mode** (Recomendado Enterprise) | DLL nativa (`dcagent.dll`) instalada en la pila LSA de **cada** Domain Controller | DC → Collector (`UDP 8002` por defecto); Collector → FortiGate (`TCP 8000`); Collector ↔ DC (`LDAP/LDAPS 389/636`) | Detección instantánea en milisegundos, consumo mínimo de I/O y CPU en los DCs, alta escalabilidad (>10,000 usuarios) | Exige **reiniciar cada DC** tras instalar o actualizar la DLL; si falta en un solo DC, esos logons se pierden |
| **Collector Agent Polling Mode** | El Collector Agent consulta remotamente los *Security Event Logs* de los DCs vía WMI o WinSecLog (SMB/RPC) | Collector → DC (`TCP 445`, `TCP 135` + RPC dinámico o WMI); Collector → FortiGate (`TCP 8000`) | Cero software instalado en Domain Controllers y sin ventanas de reinicio en AD | Latencia de 5 a 15 segundos entre el logon y la detección; mayor tráfico SMB/RPC y carga de lectura de logs en DCs |
| **FortiGate Agentless Polling Mode** | El demonio `fsso_polling` dentro del propio FortiGate consulta directamente a los DCs por WMI/WinSecLog | FortiGate → DC (`TCP 445/135`, `LDAP 389/636`) | No requiere servidor Windows dedicado para el Collector Agent; rápido para sedes pequeñas | Consume CPU/RAM del firewall; no soporta *Workstation Verify*, *TS Agent* ni redundancia Collector; límite práctico bajo |
| **RADIUS Accounting / Syslog FSSO** | Switch Wi-Fi, NAC (FortiNAC/ISE) o VPN envía paquetes `RADIUS Start/Stop` o Syslog parseado al Collector o FortiGate | `UDP 1813` (RADIUS Accounting) o `UDP 514` (Syslog) | Ideal para clientes macOS/Linux/BYOD que no generan eventos de logon Kerberos en AD | Requiere infraestructura NAC o controladora inalámbrica capaz de incluir `User-Name` + `Framed-IP-Address` |

> **Regla de oro arquitectónica:** Si implementas **DC Agent Mode**, instala la DLL en **todos los Controladores de Dominio** del bosque o sitio que puedan autenticar usuarios de la red protegida. Si un DC carece de agente, cualquier usuario cuyo tráfico Kerberos recaiga sobre ese DC navegará sin identidad conocida y caerá en el `Implicit Deny` o en políticas genéricas no deseadas.

---

## 2. Mecánica Interna: Resolución DNS, LDAP Modes y Validación de Estaciones

Un error frecuente entre ingenieros es asumir que Active Directory entrega al Collector Agent la dirección IP exacta del usuario lista para enviarse al FortiGate. En la práctica, el flujo interno del Collector Agent ejecuta un pipeline de cuatro fases críticas donde reside el 80 % de los fallos en producción:

### Fase A: Captura del Evento y Filtrado de Cuentas (`Ignore Users`)
Los servidores Windows generan miles de eventos `4624` (Logon Type 3 de red, acceso a carpetas compartidas, impresoras o tareas programadas) y logons de cuentas de máquina (`PC-FIN01$`). El DC Agent y el Polling Mode filtran eventos irrelevantes y comparan el nombre de cuenta contra la lista **Ignore Users**. Si una cuenta de servicio (`svc_backup`, `svc_antivirus`) inicia una sesión remota sobre la IP de un usuario real mientras este trabaja, el Collector sobreescribiría al usuario legítimo si dicha cuenta de servicio no está explícitamente ignorada.

### Fase B: Resolución Nombre-a-IP y Dependencia Crítica de DNS
Muchos eventos de Windows solo contienen el **nombre NetBIOS o FQDN de la estación** (por ejemplo, `WS-CONTAB-04.empresa.local`). El Collector Agent consulta al servidor DNS configurado para obtener la IP actual.
- Si los registros **DNS dinámicos (DDNS)** fallan o tienen un *scavenging* lento, DNS devolverá una IP antigua que ahora pertenece a otra laptop en DHCP, provocando que FortiGate asigne los permisos de Dirección General a un equipo de prácticas.
- En entornos con VPN SSL/IPsec o Wi-Fi con múltiples VLANs, el intervalo **IP Change Check** (`60 segundos` recomendado) obliga al Collector a re-consultar DNS periódicamente para actualizar la IP si el usuario cambió de subred sin cerrar sesión.

### Fase C: Consulta de Grupos LDAP (Modo Standard vs Advanced)
El FortiGate y el Collector deben acordar el formato exacto del nombre de los grupos AD:
- **Standard Access Mode:** Usa la convención `Windows NetBIOS` (`DOMINIO\Grupo`) y depende de llamadas NetBIOS/WinAPI. No soporta grupos anidados complejos ni filtros avanzados con facilidad.
- **Advanced Access Mode (Recomendado):** Utiliza el **Distinguished Name (DN)** estándar de LDAP (`CN=Finanzas,OU=Departamentos,DC=empresa,DC=local`). Soporta **grupos anidados**, búsquedas en múltiples dominios dentro del bosque y conexión cifrada mediante **LDAPS (TCP 636)** hacia Active Directory. Es imprescindible que la selección en FortiGate (`config user fsso -> set ldap-server`) y el modo configurado en el Collector Agent coincidan; de lo contrario, las membresías nunca empatarán con las políticas.

### Fase D: Verificación de Estación (`Workstation Verify`) y `Dead Entry Timeout`
¿Cómo sabe FortiGate que un usuario apagó su PC o se fue a casa si Windows rara vez envía un evento limpio de *logoff* al apagar de golpe?
1. **Workstation Verify (`3–5 min`):** El Collector Agent realiza una comprobación activa (vía **WMI** o **Remote Registry** `TCP 445`) contra la estación cliente preguntando quién posee la sesión interactiva activa. Si el equipo está apagado o el usuario cerró sesión, la entrada se elimina y se envía la baja al FortiGate por TCP 8000. *Nota:* El firewall local de Windows en los endpoints debe permitir tráfico WMI/Remote Registry desde la IP del servidor Collector Agent.
2. **Dead Entry Timeout (`480 min` por defecto):** Si el *Workstation Verify* falla porque el firewall de host bloquea WMI en los PCs, la sesión expirará automáticamente tras el tiempo configurado (en minutos). Configurarlo en `0` desactiva la expiración por tiempo y confía ciegamente en *Workstation Verify*, lo cual es peligroso si los equipos tienen bloqueo WMI.

---

## 3. Temporizadores Críticos y Escenarios Multi-Usuario (RDS / Citrix)

| Parámetro en Collector Agent | Valor por Defecto | Ajuste Recomendado en Producción | Impacto Técnico y Riesgo de Mal Ajuste |
| :--- | :--- | :--- | :--- |
| **Workstation Verify Interval** | `5 min` | `3–5 min` | Intervalos menores (`1 min`) saturan WMI y conexiones SMB en redes grandes; intervalos altos dejan sesiones muertas demasiado tiempo |
| **Dead Entry Timeout** | `480 min` (8 h) | `240–480 min` (o `60 min` en Wi-Fi invitados) | Si es menor a la jornada laboral y WMI está bloqueado en endpoints, desconecta al usuario a mitad del día |
| **IP Change Check Interval** | `60 seg` | `30–60 seg` | Vital en redes con DHCP de *lease* corto o transición rápida entre cable Ethernet y Wi-Fi corporativo |
| **Cache User Group Lookup** | `1440 min` | `120–360 min` | Evita consultar AD constantemente, pero si un administrador añade un usuario a un grupo nuevo, tardará ese tiempo en reflejarse salvo `execute fsso refresh` |
| **Logon Event Cache / Polling Interval** | `10 seg` | `5–10 seg` (solo Polling Mode) | Reducirlo a `1–2 seg` multiplica la carga sobre el servicio `EventLog` de los Controladores de Dominio |

### Escenario Especial: Servidores Terminal Server (RDS) y Citrix Virtual Apps
En un servidor Windows RDS o Citrix donde 40 usuarios trabajan simultáneamente sobre la **misma dirección IP** (por ejemplo, `10.10.50.10`), la tupla tradicional `IP -> Usuario` colapsa porque el último usuario en iniciar sesión sobreescribiría a los 39 restantes.
Para resolverlo se despliega el **Fortinet Terminal Services Agent (TS Agent)** directamente sobre cada servidor RDS/Citrix:
- El TS Agent intercepta la pila de sockets de Windows y asigna a cada sesión de usuario un **rango exclusivo de puertos origen TCP/UDP** (por ejemplo, `jdoe`: puertos `10000–10199`, `mgarcia`: puertos `10200–10399`).
- El TS Agent reporta al Collector Agent (y este al FortiGate) la tupla extendida `IP + Rango de Puertos Origen -> Usuario`.
- De esta forma, cuando el FortiGate recibe un paquete con `srcip=10.10.50.10` y `srcport=10245`, identifica inequívocamente que pertenece a `mgarcia` y aplica su política de seguridad específica.

---

## 4. Configuración Completa en FortiOS CLI (Conector, Redundancia, LDAPS y Políticas)

El siguiente bloque implementa una arquitectura FSSO resiliente con doble Collector Agent (primario/secundario), servidor LDAPS corporativo para resolución de grupos en modo avanzado, grupo tipo `fsso-service` y política UTM basada en identidad.

```fortigate
# 1. Definir el servidor Active Directory sobre LDAPS (TCP 636) para validacion de grupos
config user ldap
    edit "AD_CORP_LDAPS"
        set server "10.10.1.10"
        set secondary-server "10.10.1.11"
        set cnid "sAMAccountName"
        set dn "DC=empresa,DC=local"
        set type regular
        set username "CN=svc_fortigate_ldap,OU=ServiceAccounts,DC=empresa,DC=local"
        set password ENC_PASSWORD_LDAP
        set secure ldaps
        set port 636
        set ca-cert "CORP_ROOT_CA"
    next
end

# 2. Configurar el conector FSSO hacia los Collector Agents con TLS/SSL y timeout de sesion
config user fsso
    edit "FSSO_COLLECTOR_CLUSTER"
        set server "10.10.1.20"
        set port 8000
        set password "FSSOSharedSecret2026!"
        set server2 "10.10.1.21"
        set port2 8000
        set ldap-server "AD_CORP_LDAPS"
        set source-ip 10.10.1.1
        set ssl enable
        set ssl-trusted-cert "FSSO_COLLECTOR_CERT"
        set group-poll-interval 30
        set logon-timeout 480
    next
end

# 3. Mapear grupos de seguridad de Active Directory (Advanced Mode DN exacto)
config user group
    edit "GRP_FSSO_FINANZAS"
        set group-type fsso-service
        set member "CN=GRP_Finanzas,OU=Departamentos,DC=empresa,DC=local"
    next
    edit "GRP_FSSO_TI_ADMINS"
        set group-type fsso-service
        set member "CN=GRP_TI_Admins,OU=Departamentos,DC=empresa,DC=local"
    next
end

# 4. Politicas ordenadas: primero acceso privilegiado TI, luego Finanzas y fallback controlado
config firewall policy
    edit 10
        set name "WEB_TI_ADMINS_FSSO"
        set srcintf "port2"
        set dstintf "port1"
        set action accept
        set srcaddr "LAN_CORP"
        set dstaddr "all"
        set groups "GRP_FSSO_TI_ADMINS"
        set schedule "always"
        set service "ALL"
        set inspection-mode proxy
        set utm-status enable
        set ssl-ssh-profile "DEEP_INSPECTION_CORP"
        set av-profile "AV_CORP_STRICT"
        set webfilter-profile "WF_TI_UNRESTRICTED"
        set logtraffic all
        set nat enable
    next
    edit 12
        set name "WEB_FINANZAS_FSSO"
        set srcintf "port2"
        set dstintf "port1"
        set action accept
        set srcaddr "LAN_CORP"
        set dstaddr "all"
        set groups "GRP_FSSO_FINANZAS"
        set schedule "always"
        set service "HTTP" "HTTPS" "DNS"
        set inspection-mode proxy
        set utm-status enable
        set ssl-ssh-profile "DEEP_INSPECTION_CORP"
        set av-profile "AV_CORP_STRICT"
        set webfilter-profile "WF_FINANZAS"
        set logtraffic all
        set nat enable
    next
end
```

---

## 5. Escenario Práctico Resuelto: Despliegue Multi-Sede con Redundancia y Fallback

Supongamos una empresa con dos centros de datos (`DC1` en `10.10.1.0/24` y `DC2` en `10.20.1.0/24`) y 1,800 estaciones en VLANs de usuarios (`10.30.0.0/16`). El equipo de ingeniería debe garantizar cero interrupciones si cae un controlador de dominio o un servidor Collector Agent:

1. **Instalación de DC Agents:** Se instala `dcagent.dll` en los cuatro Controladores de Dominio (`DC01`, `DC02` en sitio principal y `DC03`, `DC04` en sitio secundario), configurando en todos ellos la IP de ambos Collector Agents (`10.10.1.20` como primario y `10.10.1.21` como secundario).
2. **Sincronización entre Collectors:** En la consola del Collector Agent, ambos servidores comparten la lista *Group Filter* configurada en **Advanced Mode** y habilitan *SSL Encryption* en el puerto `TCP 8000` junto con el puerto de replicación entre Collectors si operan en pareja redundante.
3. **Resolución DNS y VLANs:** Se asegura que las subredes DHCP actualicen dinámicamente el DNS interno de AD (`Secure Dynamic Updates`) con *scavenging* de 2 días, y se abre `TCP 445 / WMI` únicamente desde `10.10.1.20` y `10.10.1.21` hacia las VLANs de usuarios mediante GPO de Windows Defender Firewall para que *Workstation Verify* opere al 100 %.
4. **Regla de Fallback Controlado (Buenas Prácticas):** Debajo de las políticas FSSO (IDs 10 y 12), se crea una política ID 99 para `LAN_CORP` **sin grupos** con acceso estrictamente limitado a puertos esenciales de arranque (`DNS`, `NTP`, `Windows Update`, `AD/Kerberos`) o con **Portal Cautivo Activo** para usuarios invitados/Linux no mapeados por FSSO, evitando así bloquear actualizaciones del sistema operativo antes de que el usuario inicie sesión.

---

## 6. Comandos de Verificación y Salidas Reales de Diagnóstico (`authd`)

```fortigate
# 1. Validar estado del túnel TCP/TLS 8000 entre FortiGate y Collector Agent
FGT-CORE-01 # diagnose debug authd fsso server-status

Server Name              Connection Status     Version          Address
-----------              -----------------     -------          -------
FSSO_COLLECTOR_CLUSTER   connected             FSSO 5.0.0312    10.10.1.20

# 2. Listar sesiones activas aprendidas por FortiGate (incluyendo puertos si hay TS Agent)
FGT-CORE-01 # diagnose debug authd fsso list

----FSSO logons----
IP: 10.30.12.45  User: jdoe  Groups: CN=GRP_FINANZAS,OU=DEPARTAMENTOS,DC=EMPRESA,DC=LOCAL  Workstation: PC-FIN01.EMPRESA.LOCAL  MemberOf: GRP_FSSO_FINANZAS
IP: 10.30.14.88  User: rsalazar  Groups: CN=GRP_TI_ADMINS,OU=DEPARTAMENTOS,DC=EMPRESA,DC=LOCAL  Workstation: LAP-TI02.EMPRESA.LOCAL  MemberOf: GRP_FSSO_TI_ADMINS
IP: 10.10.50.10  User: mgarcia  Groups: CN=GRP_FINANZAS,OU=DEPARTAMENTOS,DC=EMPRESA,DC=LOCAL  Workstation: RDS-SRV01  Port Range(s): 10200-10399  MemberOf: GRP_FSSO_FINANZAS
Total number of logons listed: 3, filtered: 0
----end of FSSO logons----

# 3. Filtrar por usuario o IP, refrescar grupos AD manualmente y depurar eventos en vivo
FGT-CORE-01 # diagnose debug authd fsso filter user jdoe
FGT-CORE-01 # diagnose debug authd fsso list
FGT-CORE-01 # execute fsso refresh
FGT-CORE-01 # diagnose debug reset
FGT-CORE-01 # diagnose debug application authd -1
FGT-CORE-01 # diagnose debug enable
```

---

## Errores comunes y troubleshooting en producción

1. **Estado `disconnected` en `diagnose debug authd fsso server-status`:**
   - **Causa:** El firewall de Windows del servidor Collector bloquea `TCP 8000`, la contraseña precompartida (`password`) difiere, o `ssl enable` está activo en FortiGate pero deshabilitado en el Collector (o el certificado no coincide).
   - **Solución:** Verificar escucha con `netstat -ano | findstr :8000` en el Collector y realizar captura en FortiGate con `diagnose sniffer packet any "host 10.10.1.20 and port 8000" 4`.
2. **El usuario aparece en `fsso list`, pero el campo `MemberOf:` está vacío y cae en `Implicit Deny`:**
   - **Causa:** El Collector está en modo *Standard* (`DOMINIO\Grupo`), mientras el grupo FortiGate apunta a un DN LDAP (`CN=...`), o bien el grupo de AD no fue añadido al **Group Filter** dentro del Collector Agent.
   - **Solución:** Unificar ambos lados en **Advanced Mode**, incluir el DN exacto en el *Group Filter* del Collector y ejecutar `execute fsso refresh`.
3. **Un usuario pierde acceso repentinamente o hereda permisos de otro departamento:**
   - **Causa:** Una tarea programada de respaldo o escáner de inventario inició sesión remota (`Logon Type 3`) sobre su PC y sobreescribió la sesión, o existen registros DNS duplicados (`A`/`PTR`) en DHCP.
   - **Solución:** Añadir todas las cuentas `svc_*`, cuentas administrativas de escaneo y sufijos `$` a **Ignore Users** en el Collector Agent, habilitar *DNS Scavenging* en Active Directory y reducir `IP Change Check` a `60` segundos.
4. **Usuarios que inician sesión en un edificio específico nunca aparecen en FSSO:**
   - **Causa:** Existe un Domain Controller local en ese sitio (o un RODC) sin `dcagent.dll` instalada o con `UDP 8002` bloqueado hacia el Collector Agent central.
   - **Solución:** Auditar todos los DCs con `nltest /dclist:empresa.local` e instalar el DC Agent o agregar el DC faltante a la lista de polling del Collector.

---

## Checklist de dominio y verificación rápida

- [ ] Confirmar que `dcagent.dll` está instalado y activo en **el 100 % de los Domain Controllers** (o todos los DCs añadidos en Polling Mode).
- [ ] Verificar sincronización horaria NTP exacta entre Domain Controllers, Collector Agent y FortiGate (crítico para Kerberos y logs).
- [ ] Validar que el modo **Advanced LDAP** (`CN=...`) y los filtros de grupo (*Group Filter*) coinciden exactamente con `config user group` en FortiGate.
- [ ] Poblar la lista **Ignore Users** con cuentas de servicio, administradores remotos automatizados y cuentas de máquina.
- [ ] Confirmar apertura de `TCP 8000` (Collector → FortiGate) y `TCP 445 / WMI` (Collector → Endpoints) para que *Workstation Verify* purgue sesiones cerradas.
- [ ] Desplegar **TS Agent** en cualquier servidor RDS, Citrix o VDI compartido por múltiples sesiones simultáneas.
- [ ] Comprobar periódicamente `diagnose debug authd fsso server-status` y validar en `diagnose debug authd fsso list` que `MemberOf:` resuelve el grupo esperado.
