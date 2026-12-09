---
title: "Arquitectura DNS Empresarial: Jerarquía, Registros, DNSSEC y Diagnóstico"
order: 8
duration: 45
objectives:
  - "Trazar el flujo completo de resolución DNS recursiva e iterativa desde servidores Root y TLD hasta servidores autoritativos."
  - "Diferenciar y configurar los registros DNS esenciales (A, AAAA, CNAME, MX, PTR, SRV, TXT, NS y SOA)."
  - "Comprender Split-DNS, transferencias de zona (AXFR/IXFR), seguridad criptográfica DNSSEC, DoT/DoH y diagnóstico experto con dig."
examTopics: ["4.3"]
quiz:
  - q: "¿Qué registro DNS asocia una dirección IP con su nombre de dominio (Resolución Inversa) y es fundamental para auditoría de logs, correo y FSSO?"
    options:
      - "PTR (Pointer Record) dentro de las zonas in-addr.arpa o ip6.arpa"
      - "CNAME (Canonical Name)"
      - "SRV (Service Locator)"
      - "AAAA (IPv6 Host Address)"
    answer: 0
    explain: "Los registros PTR traducen direcciones IPv4 (.in-addr.arpa) e IPv6 (.ip6.arpa) de vuelta hacia un FQDN; son críticos en correo antispam y FSSO."
  - q: "¿Qué puertos y protocolos estándar utiliza DNS tradicional para consultas de clientes frente a transferencias de zona o respuestas extensas?"
    options:
      - "UDP/53 para consultas estándar y TCP/53 para transferencias de zona (AXFR/IXFR) y respuestas grandes (>512 B sin EDNS0)"
      - "TCP/22 y UDP/161 exclusivamente"
      - "UDP/67 para consultas y TCP/80 para zonas"
      - "TCP/443 exclusivamente en cualquier sistema operativo"
    answer: 0
    explain: "DNS usa UDP puerto 53 para consultas ligeras de baja latencia y TCP puerto 53 para respuestas truncadas, DNSSEC pesado o transferencias de zona AXFR/IXFR."
  - q: "¿Qué diferencia fundamental existe entre una consulta DNS Recursiva y una Iterativa?"
    options:
      - "En la recursiva el resolver se encarga de obtener la respuesta final completa; en la iterativa el servidor responde con la mejor referencia (Root -> TLD -> Autoritativo) que conoce"
      - "La recursiva solo resuelve IPv6 y la iterativa solo IPv4"
      - "La iterativa cifra el tráfico mediante TLS y la recursiva no"
      - "No existe ninguna diferencia operativa entre ambas"
    answer: 0
    explain: "El PC cliente envía una consulta recursiva a su servidor DNS local, el cual ejecuta consultas iterativas por niveles hasta obtener la IP autoritativa y cachearla."
  - q: "¿Qué registros específicos permiten descubrir automáticamente los controladores Active Directory (LDAP/Kerberos) o el WLC Cisco dentro de una red corporativa?"
    options:
      - "SRV (para servicios como _ldap._tcp) y registros A especiales como cisco-capwap-controller"
      - "MX exclusivamente"
      - "PTR exclusivamente"
      - "SOA de nivel raíz"
    answer: 0
    explain: "Active Directory y telefonía SIP dependen de registros SRV (_servicio._protocolo), mientras que un AP Cisco busca el registro A cisco-capwap-controller.<dominio>."
---

## Para qué sirve este tema

Cuando "Internet no funciona", en más de la mitad de los incidentes la conectividad IP (`ping 8.8.8.8`) funciona perfectamente pero falla **DNS (Domain Name System)**. Sin DNS, no operan navegadores web, correo corporativo, certificados TLS, autenticación Active Directory (**Kerberos / LDAP / FSSO**), teléfonos IP ni el descubrimiento automático de controladores inalámbricos. Dominar la arquitectura jerárquica de nombres, los tipos de registros, la resolución inversa y la seguridad DNS (**DNSSEC / DoT / DoH**) es imprescindible tanto para **CCNA 200-301** como para **Linux RHCSA** y **Ciberseguridad**.

## Jerarquía Global y Flujo de Resolución (Recursivo vs Iterativo)

DNS es una base de datos distribuida en forma de árbol invertido encabezada por la raíz (`.`):

```text
[ Cliente PC ] --(1. Consulta Recursiva: www.cisco.com?)--> [ Resolver DNS Corporativo (Caché) ]
                                                                 |      ^
      (2. Iterativa: ¿.com?) ------------------------------------+      | (3. NS TLD .com)
      [ Root Server (.) ]                                               |
                                                                 v      |
      (4. Iterativa: ¿cisco.com?) -------------------------> [ TLD Server (.com) ]
                                                                 |      ^
                                                                 |      | (5. NS ns1.cisco.com)
      (6. Iterativa: IP final) ---> [ Servidor Autoritativo cisco.com ]-+
                                                                 |
[ Cliente PC ] <---(7. Respuesta cacheada según TTL)-------------+
```

1. **Consulta Recursiva (`RD=1`):** El cliente solicita al resolver configurado (ej. `10.10.1.10` o `1.1.1.1`) la respuesta definitiva; el resolver asume el trabajo completo de preguntar hacia arriba o devolver su caché mientras no expire el **TTL**.
2. **Consulta Iterativa:** Los servidores Root (`13` clústeres lógicos `a.root-servers.net` a `m.root-servers.net` mediante **Anycast**) y los **TLD (`.com`, `.org`, `.mx`, `.es`)** nunca realizan recursión para todo Internet; devuelven referencias (`NS` + *Glue Records*) apuntando al siguiente nivel autoritativo.

## Taxonomía Completa de Registros DNS

| Tipo | Nombre | Función Exacta | Ejemplo Real |
| :--- | :--- | :--- | :--- |
| **`A`** | Host IPv4 | Mapea FQDN → dirección **IPv4 (32 bits)** | `srv-web.corp.local. IN A 172.16.50.10` |
| **`AAAA`** | Host IPv6 | Mapea FQDN → dirección **IPv6 (128 bits)** | `srv-web.corp.local. IN AAAA 2001:db8:50::10` |
| **`CNAME`** | Alias Canónico | Apunta un alias hacia otro **nombre DNS** (nunca IP directa ni en zona raíz `@`) | `portal.corp.local. IN CNAME srv-web.corp.local.` |
| **`MX`** | Mail Exchanger | Indica servidor(es) de correo entrante y su **prioridad** (menor número gana) | `empresa.com. IN MX 10 mail1.empresa.com.` |
| **`PTR`** | Pointer (Inverso) | Mapea IP → FQDN bajo `.in-addr.arpa` / `.ip6.arpa` | `10.50.16.172.in-addr.arpa. IN PTR srv-web.corp.local.` |
| **`SRV`** | Service Locator | Localiza puerto y host de servicios (`_ldap._tcp`, `_sip._tcp`, `_kerberos`) | `_ldap._tcp.dc._msdcs.corp.local. IN SRV 0 100 389 dc1.corp.local.` |
| **`TXT`** | Texto Arbitrario | Validación de propiedad y antispam de correo (**SPF, DKIM, DMARC**) | `empresa.com. IN TXT "v=spf1 mx -all"` |
| **`NS`** | Name Server | Delega qué servidores DNS son autoritativos para la zona | `corp.local. IN NS ns1.corp.local.` |
| **`SOA`** | Start of Authority | Metadatos de zona: servidor primario, email admin, **Serial** y timers de réplica | `Serial: 2026120801, Refresh: 3600, Retry: 600, Expire: 604800` |

## Split-DNS, Transferencias de Zona y Configuración en Cisco IOS

En redes empresariales, el mismo dominio (`empresa.com`) suele usar **Split-Brain DNS (Split-DNS)**: desde Internet responde la IP pública de la DMZ/VIP (`203.0.113.20`), mientras que los DNS internos responden directamente la IP privada (`172.16.50.10`) evitando tráfico *hairpin* por el firewall.

Entre servidores DNS Primario y Secundario, los cambios se replican por **TCP/53** mediante **AXFR** (transferencia completa) o **IXFR** (solo cambios desde el último `Serial`), restringidas estrictamente con ACL/TSIG para impedir que un atacante enumere todos los hosts internos mediante un `dig axfr`.

```cisco
! Configurar cliente DNS y servidor DNS interno ligero en un router Cisco IOS de sucursal
Router(config)# ip domain-lookup
Router(config)# ip domain-name corp.local
Router(config)# ip name-server 10.10.1.10 1.1.1.1
Router(config)# ip dns server
Router(config)# ip host srv-tftp.corp.local 10.10.50.25
Router(config)# ip host cisco-capwap-controller.corp.local 10.10.99.5
```

## Seguridad Moderna en DNS: DNSSEC, DoT y DoH

El DNS clásico viaja en texto plano sobre UDP/53, exponiéndolo a tres amenazas clásicas: espionaje de navegación, **DNS Spoofing / Cache Poisoning** (inyectar respuestas falsas) y **DNS Tunneling** (exfiltración de datos oculta dentro de subdominios largos).

| Protocolo / Mecanismo | Puerto / Transporte | Qué Protege Exactamente |
| :--- | :--- | :--- |
| **DNSSEC** | UDP/TCP `53` | **Autenticidad e Integridad** mediante firmas criptográficas (`RRSIG`, `DNSKEY`, `DS`): garantiza que nadie manipuló la IP devuelta, aunque **no cifra** la consulta |
| **DoT (DNS over TLS)** | **TCP `853`** | Cifra el tráfico DNS entre cliente/forwarder y resolver dentro de TLS dedicando puerto específico (fácil de monitorear y gobernar en firewalls) |
| **DoH (DNS over HTTPS)** | **TCP `443`** | Encapsula consultas DNS dentro de HTTPS estándar; dificulta distinguir tráfico DNS de navegación web en firewalls sin *SSL Deep Inspection* / *DNS Filter* |

### Diagnóstico Experto desde Linux / Kali con `dig`
```bash
# Consulta completa con traza desde Root Servers hasta el autoritativo (+trace)
dig @1.1.1.1 cisco.com A +trace

# Consultar registro inverso PTR y registros MX/TXT (SPF)
dig -x 8.8.8.8 +short
dig empresa.com MX +short
dig empresa.com TXT +short

# Probar si una zona permite transferencia no autorizada (riesgo de seguridad)
dig @10.10.1.10 corp.local AXFR
```

## Errores comunes

- **Permitir transferencias `AXFR` hacia `any` en servidores DNS internos o expuestos:** Permite a cualquier usuario con `dig axfr` descargar el mapa completo de subredes, servidores críticos e IPs internas de la organización.
- **Olvidar incrementar el número `Serial` en el registro `SOA` tras editar una zona:** Los servidores DNS secundarios jamás replicarán los nuevos registros `A`/`SRV` al comparar seriales iguales.
- **Configurar un `CNAME` en el vértice raíz del dominio (`empresa.com`) o coexistiendo con `MX`/`NS`:** Viola el RFC 1034/1912 y rompe la entrega de correo electrónico y resolución autoritativa.
- **Bloquear todo TCP/53 en ACLs o firewalls dejando solo UDP/53:** Romperá respuestas grandes de **DNSSEC** y transferencias de zona que superan `512/1232` bytes y requieren *fallback* a TCP.

## Checklist antes de avanzar

- [ ] Explico la diferencia entre consulta **recursiva** (cliente → resolver) e **iterativa** (resolver → Root → TLD → Autoritativo).
- [ ] Identifico el propósito de **A**, **AAAA**, **CNAME**, **MX**, **PTR**, **SRV**, **TXT**, **NS** y **SOA**.
- [ ] Distingo **DNSSEC** (integridad/autenticidad sin cifrado) frente a **DoT (TCP 853)** y **DoH (TCP 443)**.
- [ ] Diagnostico fallos de resolución directa, inversa y zonas con `dig +trace`, `dig -x` y `show hosts` en Cisco IOS.
