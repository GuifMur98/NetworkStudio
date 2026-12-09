---
title: "CCNA Security · Firewalls Cisco: Zone-Based Policy Firewall (ZPF) y Cisco ASA"
order: 27
category: "Ciberseguridad"
description: "Guía técnica de seguridad perimetral en Cisco: arquitectura ZPF (Class-Map, Policy-Map, Zone-Pair) en IOS y configuración de interfaces, DMZ y NAT en Cisco ASA 9.x."
readTimeMinutes: 50
---

# Manual Técnico: Firewalls Cisco IOS ZPF, Cisco ASA y Hardening Perimetral

## 1. Propósito Operativo y Estrategia de Defensa en Profundidad

Un perímetro corporativo moderno no puede depender únicamente de listas de control de acceso estáticas (*Stateless ACLs*). Las ACLs tradicionales inspeccionan cada paquete de forma aislada sin recordar si pertenece a una conexión TCP legítima iniciada desde la LAN interna o a un escaneo malicioso entrante desde Internet; para permitir el tráfico de retorno requieren reglas excesivamente permisivas o heurísticas frágiles como `established` que no protegen UDP ni protocolos con canales dinámicos.

Para implementar una auténtica arquitectura de **Defensa en Profundidad (*Defense in Depth*)**, las redes Cisco combinan segmentación de Capa 2 en switches de acceso (**Port Security, DHCP Snooping, Dynamic ARP Inspection**) con firewalls de **Inspección de Estado (*Stateful Inspection*)** en Capa 3/4/7: **Zone-Based Policy Firewall (ZPF)** directamente en routers Cisco IOS/IOS-XE para sucursales y perímetros integrados, y appliances dedicados **Cisco ASA 9.x / ASAv** para datacenters y fronteras de alta capacidad con DMZ. Este manual detalla la mecánica interna de ambos motores, sus diferencias críticas de evaluación y despliegues completos listos para laboratorio y producción.

---

## 2. Arquitectura Defensa en Profundidad: ZPF, Cisco ASA y Hardening L2

La seguridad perimetral efectiva distribuye controles complementarios en cada frontera de confianza para que ningún fallo único comprometa los activos internos.

![Arquitectura Defensa en Profundidad: Cisco ZPF, ASA Security Levels y Hardening L2](/illustrations/manuals/ccna-security-hardening-asa-zpf.svg)

### Comparativa Arquitectónica: ACL Extendida vs Cisco IOS ZPF vs Cisco ASA

| Mecanismo | Motor de Inspección | Modelo de Gobernanza | Política por Defecto | Aplicación Típica |
| :--- | :--- | :--- | :--- | :--- |
| **ACL Extendida IOS** | **Stateless** (paquete a paquete, sin tabla de sesiones) | Por interfaz y sentido (`in` / `out`) | **Permitido** todo hasta asociar una ACL en la interfaz | Filtrado rápido de plano de gestión (VTY), anti-spoofing básico |
| **Cisco IOS ZPF** | **Stateful** (tabla de sesiones TCP/UDP/ICMP + ALG FTP/SIP) | **Zonas de Seguridad** + **Zone-Pairs** unidireccionales | Misma zona **permitida**; entre zonas distintas **bloqueado** | Routers ISR/ASR en sucursales sin firewall dedicado |
| **Cisco ASA 9.x** | **Stateful** (motor de sesiones + MPF *Modular Policy Framework*) | **Security Levels (`0–100`)** + ACLs explícitas | Mayor → menor `security-level` **permitido**; menor → mayor **bloqueado** | Firewalls de datacenter, perímetro principal con DMZ y VPNs |

---

## 3. Deep-Dive: Zone-Based Policy Firewall (ZPF) en Cisco IOS (C3PL)

**C3PL (*Cisco Common Classification Policy Language*)** —la misma sintaxis modular utilizada en QoS— estructura el firewall ZPF en cuatro bloques estrictamente ordenados:
1. **Clasificación (`class-map type inspect`):** Define *qué* tráfico coincide mediante protocolos L4/L7 (`match protocol tcp`, `http`, `dns`), ACLs (`match access-group`) o combinaciones lógicas (`match-all` = AND, `match-any` = OR).
2. **Política (`policy-map type inspect`):** Define *qué acción* aplicar a cada clase:
   - **`inspect`:** Acción *stateful*. Crea una entrada dinámica en la tabla de sesiones del firewall y abre automáticamente el flujo de retorno específico (`IP/Puerto` inversos y números de secuencia TCP válidos).
   - **`pass`:** Acción *stateless*. Reenvía el paquete sin crear entrada de estado. Si usas `pass` en un sentido, deberás crear otro `zone-pair` inverso con `pass` para el tráfico de retorno.
   - **`drop`:** Descarta el paquete (opcionalmente añadiendo `log` para auditoría Syslog).
3. **Zonas (`zone security`):** Agrupaciones lógicas de interfaces físicas o subinterfaces (`ZONA-INSIDE`, `ZONA-DMZ`, `ZONA-OUTSIDE`).
4. **Pares de Zonas (`zone-pair security`):** Enlazan un origen y un destino unidireccional (`source X destination Y`) asociando el `policy-map`.

### Matriz de Acciones ZPF (`policy-map type inspect`) y Comportamiento de Retorno

| Acción ZPF | Estado (*Stateful*) | Tráfico de Retorno | Uso Recomendado en Producción |
| :--- | :--- | :--- | :--- |
| **`inspect`** | **Sí** (crea entrada dinámica en tabla de sesiones) | Permitido automáticamente si coincide con la sesión iniciada | Tráfico de usuarios (`INSIDE` → `OUTSIDE`) y servicios DMZ publicados |
| **`pass`** | **No** (*Stateless*, sin seguimiento de sesión) | **Bloqueado** salvo que exista un `zone-pair` inverso explícito | Tráfico que no requiere inspección de estado (ej. túneles IPsec ESP o protocolos internos específicos) |
| **`drop`** | **No** | Descartado silenciosamente (añade `log` para auditoría Syslog) | Regla `class-default` de cierre y bloqueo explícito de protocolos inseguros |

### Las Cuatro Reglas de Oro de Evaluación ZPF
1. **Tráfico Intra-zona:** Interfaces asignadas a la misma zona intercambian tráfico libremente sin inspección, salvo que definas políticas explícitas intra-zona.
2. **Tráfico Inter-zona:** Entre cualquier par de zonas distintas, **todo el tráfico está bloqueado por defecto** mientras no exista un `zone-pair` que lo permita o inspeccione.
3. **Frontera Zona ↔ Sin Zona:** Una interfaz miembro de una zona **nunca** puede intercambiar tráfico con una interfaz que no pertenezca a ninguna zona.
4. **La Zona `self`:** El tráfico originado por el propio router o destinado a sus interfaces (OSPF, BGP, SSH de gestión, NTP) pertenece a la zona reservada **`self`**. Por defecto está permitido para no desconectar el plano de control al activar ZPF, a menos que configures explícitamente un `zone-pair` con `source self` o `destination self`.

### Despliegue Completo ZPF: LAN (`INSIDE`) → `DMZ` → Internet (`OUTSIDE`)

```cisco
configure terminal
! 1. ACL para identificar servicios publicados en servidor DMZ (172.16.50.10)
ip access-list extended ACL-WEB-DMZ
 permit tcp any host 172.16.50.10 eq 443
 permit tcp any host 172.16.50.10 eq 80

! 2. Class-maps de clasificación (match-any = OR; match-all = AND)
class-map type inspect match-any CM-TRAFICO-SALIDA
 match protocol tcp
 match protocol udp
 match protocol icmp

class-map type inspect match-all CM-OUT-TO-DMZ
 match access-group name ACL-WEB-DMZ
 match protocol tcp

! 3. Policy-maps con inspección stateful y drop + log explícito en class-default
policy-map type inspect PM-IN-TO-OUT
 class type inspect CM-TRAFICO-SALIDA
  inspect
 class class-default
  drop log

policy-map type inspect PM-OUT-TO-DMZ
 class type inspect CM-OUT-TO-DMZ
  inspect
 class class-default
  drop log

! 4. Crear zonas y asociar interfaces
zone security ZONA-INSIDE
zone security ZONA-OUTSIDE
zone security ZONA-DMZ

interface GigabitEthernet0/0
 description LAN Interna
 zone-member security ZONA-INSIDE
interface GigabitEthernet0/1
 description WAN ISP
 zone-member security ZONA-OUTSIDE
interface GigabitEthernet0/2
 description Servidores Publicos DMZ
 zone-member security ZONA-DMZ

! 5. Enlazar zonas mediante Zone-Pairs unidireccionales
zone-pair security ZP-IN-OUT source ZONA-INSIDE destination ZONA-OUTSIDE
 service-policy type inspect PM-IN-TO-OUT

zone-pair security ZP-IN-DMZ source ZONA-INSIDE destination ZONA-DMZ
 service-policy type inspect PM-IN-TO-OUT

zone-pair security ZP-OUT-DMZ source ZONA-OUTSIDE destination ZONA-DMZ
 service-policy type inspect PM-OUT-TO-DMZ
end
```

---

## 4. Cisco ASA 9.x: Security Levels, Auto/Manual NAT y Reglas Pre/Post 8.3

A diferencia de ZPF, **Cisco ASA** asigna a cada interfaz un nombre lógico (`nameif`) y un **nivel de seguridad (`security-level`)** entre `0` (máxima desconfianza, típicamente `outside`) y `100` (máxima confianza, típicamente `inside`), reservando valores intermedios como `50` para `dmz`.

### Reglas de Evaluación de Tráfico en Cisco ASA
- **Mayor → Menor (ej. `inside 100` → `outside 0` o `inside 100` → `dmz 50`):** Permitido por defecto e inspeccionado de forma stateful para TCP y UDP si no existe una ACL restrictiva en la interfaz entrante.
- **Menor → Mayor (ej. `outside 0` → `dmz 50` o `dmz 50` → `inside 100`):** **Bloqueado por defecto**. Requiere una `access-list` explícita aplicada en sentido `in` en la interfaz de menor confianza.
- **Mismo nivel de seguridad (ej. dos interfaces con `security-level 50`):** Bloqueado por defecto. Se habilita globalmente con `same-security-traffic permit inter-interface` (o `intra-interface` para tráfico *hairpin* que entra y sale por el mismo interfaz en túneles VPN).
- **Inspección ICMP:** De fábrica, Cisco ASA **no inspecciona ICMP en su tabla de estado**. Esto significa que un `ping` desde `inside` hacia `outside` saldrá, pero el `Echo-Reply` será descartado al regresar por `outside` salvo que habilites `inspect icmp` dentro de `policy-map global_policy`.

### Configuración Completa en Cisco ASA 9.x (Interfaces, DMZ, PAT, Static NAT y MPF)

```cisco
! 1. Interfaces de perímetro con nameif y security-level
interface GigabitEthernet0/0
 nameif outside
 security-level 0
 ip address 203.0.113.2 255.255.255.252
 no shutdown

interface GigabitEthernet0/1
 nameif inside
 security-level 100
 ip address 192.168.10.1 255.255.255.0
 no shutdown

interface GigabitEthernet0/2
 nameif dmz
 security-level 50
 ip address 172.16.50.1 255.255.255.0
 no shutdown

! 2. Ruta por defecto hacia el proveedor Internet
route outside 0.0.0.0 0.0.0.0 203.0.113.1

! 3. Auto NAT Dinámico (PAT) de Inside hacia Outside usando la IP de outside
object network OBJ-LAN-INSIDE
 subnet 192.168.10.0 255.255.255.0
 nat (inside,outside) dynamic interface

! 4. Static NAT 1:1 para publicar servidor Web DMZ con IP pública dedicada
object network OBJ-WEB-DMZ
 host 172.16.50.10
 nat (dmz,outside) static 203.0.113.10

! 5. ACL entrante en outside (desde ASA 8.3+ SIEMPRE usa la IP REAL privada de la DMZ)
access-list ACL-OUTSIDE-IN extended permit tcp any object OBJ-WEB-DMZ eq https
access-list ACL-OUTSIDE-IN extended permit tcp any object OBJ-WEB-DMZ eq www
access-group ACL-OUTSIDE-IN in interface outside

! 6. Habilitar inspección ICMP y DNS en el Modular Policy Framework (MPF)
policy-map global_policy
 class inspection_default
  inspect icmp
  inspect dns
```

**Regla crítica de ASA 8.3+ (Twice NAT / Auto NAT vs ACL):** En versiones modernas del ASA (8.3 en adelante), la etapa de **UN-NAT (búsqueda de traducción destino)** ocurre *antes* de evaluar la ACL de entrada (`access-group ... in`). Por eso, cuando un cliente externo en Internet conecta a `203.0.113.10:443`, el ASA traduce internamente el destino a `172.16.50.10` y luego evalúa `ACL-OUTSIDE-IN`. Si escribieses `203.0.113.10` en la ACL, **el tráfico sería bloqueado silenciosamente**.

---

## 5. Hardening L2 Complementario y Auditoría en Vivo con Packet-Tracer

Un firewall perimetral perfecto queda burlado si un atacante en la LAN interna realiza *ARP Spoofing* para suplantar el gateway o conecta un servidor DHCP falso. En los switches de acceso internos debes complementar el perímetro con:
- **Port Security:** Limita las MACs aprendidas por puerto (`maximum 2`, `violation restrict` o `shutdown`) mitigando ataques de inundación CAM.
- **DHCP Snooping + Dynamic ARP Inspection (DAI):** Construye una tabla dinámica `MAC ↔ IP ↔ Puerto ↔ VLAN` validando cada paquete ARP contra la base de datos de concesiones DHCP legítimas.
- **Gestión Segura OOB:** Restringe SSH/ASDM en ASA con `ssh 192.168.10.0 255.255.255.0 inside` y `http 192.168.10.0 255.255.255.0 inside`.

### Comandos de Auditoría y Salida Real de `packet-tracer` en Cisco ASA

```cisco
! Verificación en Cisco IOS ZPF:
Router# show policy-map type inspect zone-pair sessions
Router# show zone security
Router# show zone-pair security

! Verificación en Cisco ASA:
ASA# show xlate
ASA# show conn
ASA# show access-list ACL-OUTSIDE-IN
ASA# packet-tracer input outside tcp 198.51.100.50 54321 203.0.113.10 443 detailed
```

Salida real de simulación `packet-tracer` (herramienta estrella de diagnóstico en ASA sin necesidad de esperar tráfico real):

```text
Phase: 1
Type: UN-NAT
Subtype: static
Result: ALLOW
Config:
object network OBJ-WEB-DMZ
 nat (dmz,outside) static 203.0.113.10
Additional Information:
NAT divert to egress interface dmz
Untranslate 203.0.113.10/443 to 172.16.50.10/443

Phase: 2
Type: ACCESS-LIST
Subtype: log
Result: ALLOW
Config:
access-group ACL-OUTSIDE-IN in interface outside
access-list ACL-OUTSIDE-IN extended permit tcp any object OBJ-WEB-DMZ eq https

Phase: 3
Type: ROUTE-LOOKUP
Subtype: Resolve Egress Interface
Result: ALLOW
Additional Information:
found next-hop 172.16.50.10 using egress ifc dmz
...
Result:
input-interface: outside
input-status: up
output-interface: dmz
Action: allow
```

---

## 6. Escenario Práctico Resuelto: Publicación Fallida de Portal HTTPS en DMZ

**Incidente:** Se configuró Static NAT en un Cisco ASA para publicar el servidor web `172.16.50.10` bajo la IP pública `203.0.113.10`, pero los usuarios desde Internet reciben *Connection Timed Out* y el contador de `show access-list ACL-OUTSIDE-IN` permanece en `0 hitcnt`.

**Diagnóstico paso a paso:**
1. Se ejecuta `packet-tracer input outside tcp 198.51.100.50 54321 203.0.113.10 443`.
2. **Phase 1 (UN-NAT):** Muestra `Untranslate 203.0.113.10/443 to 172.16.50.10/443` → **ALLOW**.
3. **Phase 2 (ACCESS-LIST):** Muestra `Result: DROP` por `implicit rule` (`access-group ACL-OUTSIDE-IN`).
4. Al revisar `show running-config access-list ACL-OUTSIDE-IN`, se descubre que el administrador escribió:
   `access-list ACL-OUTSIDE-IN extended permit tcp any host 203.0.113.10 eq https` (la IP pública en vez de la IP privada real `172.16.50.10`).
5. **Corrección:** Reemplazar la regla usando `object OBJ-WEB-DMZ` (`172.16.50.10`). Al re-ejecutar `packet-tracer`, todas las fases devuelven `ALLOW` y el acceso HTTPS externo queda operativo de inmediato.

---

## 7. Errores Comunes y Troubleshooting en Producción

1. **Usar `pass` en lugar de `inspect` en un `policy-map type inspect` de ZPF:** `pass` no es *stateful*. Si configuras `pass` de `INSIDE` a `OUTSIDE`, el paquete saldrá, pero todo el tráfico de retorno será descartado al llegar al firewall porque no existe `zone-pair` inverso ni entrada en la tabla de estado.
2. **Olvidar `inspect icmp` en Cisco ASA:** Provoca que técnicos de red crean que no hay conectividad hacia Internet porque falla `ping 8.8.8.8`, cuando en realidad HTTPS (`TCP 443`) sí funciona perfectamente.
3. **Asociar una interfaz a ZPF sin verificar la conectividad de gestión SSH/OSPF:** Aunque el tráfico hacia `self` está permitido por defecto, si añades un `zone-pair` hacia `self` sin incluir explícitamente SSH o protocolos dinámicos en la clase permitida, perderás inmediatamente el acceso remoto al router.
4. **Habilitar `ip nat` en un router ZPF sin validar el orden de operaciones:** En Cisco IOS, el tráfico de `INSIDE` a `OUTSIDE` pasa primero por NAT/enrutamiento y luego por la política ZPF; las ACLs clasificadoras dentro de ZPF deben contemplar las IPs tras el orden correspondiente en cada sentido.

---

## 8. Checklist de Dominio y Verificación Rápida

- [ ] Diferencio el modelo de zonas (`ZPF`) del modelo jerárquico de niveles de confianza (`ASA Security Levels 0–100`).
- [ ] Estructuro correctamente ZPF en **Class-Map → Policy-Map (`inspect`/`pass`/`drop`) → Zone → Zone-Pair**.
- [ ] Recuerdo que las interfaces sin zona no hablan con interfaces en zona, y que `self` protege el plano de control del router.
- [ ] Aplico IPs privadas reales (objetos DMZ) dentro de las ACLs `outside` de Cisco ASA 8.3+.
- [ ] Utilizo `packet-tracer input <intf> ... detailed` y `show policy-map type inspect zone-pair sessions` para validar flujos antes de abrir producción.
