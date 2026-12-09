---
title: "Enumeración Profunda: Nmap Scripting Engine (NSE), SNMPwalk y DNS"
order: 3
duration: 45
objectives:
  - "Ejecutar scripts NSE por categoría (`vuln`, `discovery`, `snmp-*`, `ssh-*`) sobre routers y servidores en laboratorio."
  - "Auditar cadenas SNMPv1/v2c débiles (`public`/`private`) con `snmpwalk` y enumerar registros DNS/zonas con `dig`."
  - "Recomendar e implementar remediación inmediata con SNMPv3 authPriv y ACLs de consulta."
examTopics: ["KALI-1.3", "Nmap-NSE", "SNMP-Enum"]
lab: "kali-03-nmap-nse-snmp-dns"
quiz:
  - q: "¿Qué flag de Nmap ejecuta scripts específicos de descubrimiento y auditoría sin utilizar scripts intrusivos de DoS?"
    options:
      - "`--script discovery,safe` o `--script snmp-info,ssh2-enum-algos`"
      - "`-sO --force-dos`"
      - "`-P0 -sP`"
      - "`--disable-arp-ping` únicamente"
    answer: 0
    explain: "Nmap organiza sus +600 scripts NSE en categorías (`safe`, `discovery`, `vuln`, `exploit`, `intrusive`)."
  - q: "¿Por qué exponer SNMPv2c con community string `public` sin ACL es un hallazgo de severidad Alta en auditorías de red?"
    options:
      - "Permite leer con `snmpwalk` toda la tabla de interfaces, direcciones IP, tabla ARP, rutas, hostname y software instalado en el router"
      - "Porque SNMPv2c cifra todo con AES-256"
      - "Porque bloquea OSPF"
      - "Únicamente funciona sobre IPv6"
    answer: 0
    explain: "Con un simple community `public` un atacante mapea la topología completa de la empresa sin autenticarse."
  - q: "¿Qué consulta `dig` intenta transferir toda la zona de registros de un servidor DNS mal configurado?"
    options:
      - "`dig @<servidor-dns> <dominio> axfr`"
      - "`dig -x 8.8.8.8`"
      - "`dig MX +short`"
      - "`ping -f dns`"
    answer: 0
    explain: "Si el servidor permite AXFR a cualquier IP (`allow-transfer { any; };`), revela todos los subdominios internos."
  - q: "¿Cuál es la remediación estándar Cisco IOS frente a SNMPv2c expuesto?"
    options:
      - "Migrar a SNMPv3 con nivel `priv` (SHA + AES-128) restringido por ACL nombrada al servidor NMS"
      - "Cambiar `public` por `cisco` únicamente sin ACL"
      - "Habilitar Telnet en lugar de SNMP"
      - "Abrir UDP 161 a `any`"
    answer: 0
    explain: "SNMPv3 `authPriv` autentica el paquete y cifra las OIDs transmitidas junto con filtrado por IP origen."
---
## Para qué sirve este tema

Saber qué puertos TCP o UDP están abiertos es apenas el punto de partida de una auditoría técnica. La fase de **enumeración profunda** extrae configuraciones internas, algoritmos criptográficos débiles, tablas de enrutamiento completas y mapas de subdominios internos aprovechando servicios mal configurados. Dominar **Nmap Scripting Engine (NSE)**, **SNMP (`snmpwalk`)** y **consultas DNS (`dig`)** permite evidenciar fugas críticas de arquitectura y aplicar su remediación exacta.

## Categorías de scripts Nmap NSE y riesgo operativo

Nmap incluye más de 600 scripts escritos en Lua organizados por categorías de riesgo e impacto. Conocer qué categoría estás invocando evita interrumpir servicios productivos:

| Categoría NSE | Qué realiza | Nivel de riesgo | Ejemplo práctico en auditoría |
| :--- | :--- | :--- | :--- |
| **`safe` / `discovery`** | Extrae banners, algoritmos, registros y metadatos sin explotar ni saturar | Bajo | `ssh2-enum-algos`, `snmp-sysdescr`, `dns-nsid` |
| **`default` (`-sC`)** | Conjunto curado de scripts seguros y rápidos ejecutados automáticamente | Bajo | Detección básica de cabeceras HTTP, certificados TLS y SMB |
| **`auth` / `brute`** | Evalúa métodos de autenticación o prueba diccionarios contra servicios | Medio (bloqueos) | `snmp-brute`, `ssh-auth-methods` (cuidado con lockouts en AD) |
| **`vuln` / `exploit`** | Comprueba CVEs concretos o intenta explotar vulnerabilidades activas | Medio / Alto | `http-vuln-*`, `ssl-heartbleed` (validar siempre en ventana autorizada) |
| **`dos` / `intrusive`** | Puede saturar memoria, abrir miles de conexiones o provocar caídas | Alto (evitar) | Nunca incluir `--script all` ni `dos` en entornos de producción |

## Enumeración SSH y SNMP con Nmap NSE y `snmpwalk`

En dispositivos de red Cisco y servidores Linux, **SSH** y **SNMP (UDP 161)** revelan de inmediato si la organización mantiene estándares criptográficos modernos o configuraciones heredadas:

```bash
# 1. Enumerar algoritmos KEX, cifrados y MACs ofrecidos por OpenSSH o Cisco IOS
nmap -p 22 --script ssh2-enum-algos,ssh-auth-methods 10.88.0.1

# 2. Descubrir versión SNMP, sysDescr y probar community strings por defecto
sudo nmap -sU -p 161 --script snmp-info,snmp-sysdescr,snmp-brute 10.88.0.1

# 3. Extraer información estructurada del árbol MIB-II usando SNMPv2c 'public'
snmpwalk -v2c -c public 10.88.0.1 1.3.6.1.2.1.1          # Sistema (hostname, IOS, uptime)
snmpwalk -v2c -c public 10.88.0.1 1.3.6.1.2.1.4.20       # Direcciones IP y máscaras de interfaz
snmpwalk -v2c -c public 10.88.0.1 1.3.6.1.2.1.4.21       # Tabla de enrutamiento completa
snmpwalk -v2c -c public 10.88.0.1 1.3.6.1.2.1.4.22       # Tabla ARP (IP <-> MAC de la LAN)
```

Cuando un router responde a `snmpwalk -v2c -c public`, un atacante obtiene sin autenticarse la versión exacta de Cisco IOS (útil para buscar CVEs públicos), todas las subredes corporativas, vecinos de enrutamiento y direcciones MAC de servidores internos. Si además el community `private` tiene permisos de lectura/escritura (`RW`), es posible incluso modificar rutas o forzar la descarga de la `running-config` por TFTP.

## Enumeración DNS (AXFR) y remediación técnica

Un servidor DNS interno o perimetral mal configurado que permite transferencias de zona (**AXFR**, TCP 53) a cualquier cliente entrega el inventario completo de nombres y direcciones IP internas en una sola petición:

```bash
# 1. Consultar servidores autoritativos NS del dominio objetivo
dig @10.88.0.50 corp.local NS +short

# 2. Intentar transferencia de zona completa (AXFR) contra el DNS
dig @10.88.0.50 corp.local axfr

# 3. Enumerar registros MX, TXT (SPF/DMARC) y resolución inversa PTR
dig @10.88.0.50 corp.local TXT +short
dig @10.88.0.50 -x 10.88.0.10 +short
```

Salida típica cuando existe vulnerabilidad AXFR en un servidor BIND9 sin `allow-transfer` restringido:

```text
corp.local.             86400   IN      SOA     ns1.corp.local. admin.corp.local. 2026010101 3600 900 604800 86400
dc01.corp.local.        86400   IN      A       10.88.10.5
db-prod.corp.local.     86400   IN      A       10.88.20.14
radius.corp.local.      86400   IN      A       10.88.99.51
```

### Remediación en Cisco IOS (SNMPv3) y BIND9 (DNS)

Para cerrar definitivamente ambos vectores sin perder visibilidad de monitoreo NMS ni replicación DNS:

```text
! === 1. Cisco IOS: eliminar SNMPv1/v2c y migrar a SNMPv3 authPriv con ACL ===
no snmp-server community public
no snmp-server community private
!
ip access-list standard ACL_NMS_ONLY
 permit 10.88.99.60
 deny   any log
!
snmp-server group GRP_NMS v3 priv
snmp-server user USER_NMS GRP_NMS v3 auth sha ClaveAuthFuerte26 priv aes 128 ClavePrivFuerte26 access ACL_NMS_ONLY
```

```text
# === 2. BIND9 (/etc/bind/named.conf.local): restringir AXFR solo al DNS secundario ===
zone "corp.local" {
    type master;
    file "/etc/bind/zones/db.corp.local";
    allow-transfer { 10.88.0.51; };
    allow-recursion { 10.88.0.0/16; };
};
```

Tras aplicar los cambios, se re-ejecutan `snmpwalk -v2c -c public 10.88.0.1` (debe responder `Timeout: No Response`) y `dig @10.88.0.50 corp.local axfr` (debe devolver `; Transfer failed.`).

## Errores comunes

- **Cambiar el community `public` por otra palabra como `corp123` manteniendo SNMPv2c sin ACL ni cifrado:** las community strings viajan en texto claro por UDP 161 y siguen siendo vulnerables a captura en red o fuerza bruta.
- **Configurar SNMPv3 en modo `noAuthNoPriv` o `authNoPriv`:** sin la opción `priv` (AES-128/AES-256), las respuestas SNMP con IPs y configuraciones siguen viajando sin cifrar.
- **Asumir que bloquear UDP 53 impide transferencias DNS AXFR:** las transferencias de zona completas utilizan **TCP 53**, no UDP; el control debe aplicarse dentro del demonio DNS (`allow-transfer`) además del firewall.
- **Ejecutar scripts NSE `brute` contra servicios vinculados a Active Directory sin revisar la política de bloqueo:** `snmp-brute` no bloquea cuentas de usuario AD, pero `ssh-brute` o `smb-brute` sí pueden bloquear cuentas corporativas reales.

## Checklist antes de avanzar

- [ ] Diferenciar las categorías NSE (`safe`, `discovery`, `brute`, `vuln`, `dos`) antes de lanzar Nmap.
- [ ] Auditar algoritmos SSH y extraer MIBs de red con `snmpwalk` para evidenciar exposición SNMPv2c.
- [ ] Verificar exposición de transferencias de zona DNS mediante `dig @servidor dominio axfr`.
- [ ] Implementar SNMPv3 `authPriv` con ACL en Cisco IOS y restringir `allow-transfer` en DNS.
