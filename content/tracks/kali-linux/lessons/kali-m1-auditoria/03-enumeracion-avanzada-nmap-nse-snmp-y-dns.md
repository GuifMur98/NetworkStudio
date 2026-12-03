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
## Más Allá del Escaneo de Puertos: Enumeración Protocolo a Protocolo
Descubrir qué puertos TCP/UDP están abiertos es apenas el inicio. La fase de **Enumeración** extrae tablas internas, algoritmos débiles y metadatos aprovechando servicios mal endurecidos.

## Nmap NSE & SNMPwalk en Acción
```bash
# Enumeración de algoritmos SSH débiles y versión
nmap -p 22 --script ssh2-enum-algos,ssh-auth-methods 10.88.0.1

# Descubrimiento SNMP UDP/161 y extracción completa con snmpwalk
nmap -sU -p 161 --script snmp-brute,snmp-sysdescr 10.88.0.1
snmpwalk -v2c -c public 10.88.0.1 1.3.6.1.2.1.4.20   # Tabla IP del router
```

## Auditoría DNS AXFR y Remediación
```bash
dig @10.88.0.50 corp.local axfr
```
En cuanto se documenta el hallazgo, el Blue Team restringe AXFR únicamente al DNS secundario y sustituye SNMPv2c en Cisco IOS por:
```text
snmp-server group NMS-GRP v3 priv
snmp-server user NMS-USER NMS-GRP v3 auth sha ClaveAuth26 priv aes 128 ClavePriv26 access ACL-NMS
```
