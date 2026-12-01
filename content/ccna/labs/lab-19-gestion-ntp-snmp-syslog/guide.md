# Servicios de gestión: NTP, SNMP y Syslog

## Objetivos

- Sincronizar relojes de red mediante Network Time Protocol (NTP) con niveles de stratum.
- Habilitar marcas de tiempo precisas en milisegundos para auditoría forense.
- Enviar mensajes de registro a un servidor Syslog centralizado en función de los niveles de gravedad (0 a 7).
- Habilitar Simple Network Management Protocol (SNMP) con comunidades seguras.

## Topología

```text
[ R1 (Cliente de Gestión) ] ======= Gi0/0 (192.168.1.0/24) ======= [ R2-MGMT (Servidor NTP/Syslog) ]
```

## Direccionamiento

| Dispositivo | Interfaz | IP | Rol |
|---|---|---|---|
| R1 | Gi0/0 | 192.168.1.1/24 | Cliente NTP / Syslog / Agente SNMP |
| R2-MGMT | Gi0/0 | 192.168.1.100/24 | Servidor NTP Master / Servidor Syslog |

## Tareas

### Tarea 1 — Configuración del Servidor NTP en R2-MGMT
1. `ntp master 2`

### Tarea 2 — Configuración de R1
1. Asigna el servidor NTP: `ntp server 192.168.1.100`.
2. Configura timestamps:
   - `service timestamps log datetime msec`
   - `service timestamps debug datetime msec`
3. Configura Syslog remoto:
   - `logging host 192.168.1.100`
   - `logging trap warnings`
4. Configura SNMP:
   - `snmp-server community publicRO RO`
   - `snmp-server location DataCenter-Rack1`
   - `snmp-server contact admin@networkstudio.local`

## Verificación

- `show ntp status` confirmando sincronización (*Clock is synchronized*).
- `show ntp associations` verificando el router R2 como peer activo.
- `show logging` para revisar el búfer de logs y destinos configurados.

## Preguntas de repaso

1. ¿Qué representa el número de Stratum en NTP?
   *La distancia o número de saltos jerárquicos respecto a una fuente de reloj de referencia primaria (Stratum 0, ej. reloj atómico o GPS).*
2. ¿Cuáles son los niveles de severidad de Syslog del 0 al 7?
   *0 Emergency, 1 Alert, 2 Critical, 3 Error, 4 Warning, 5 Notice, 6 Informational, 7 Debugging.*
3. ¿Por qué SNMPv3 es superior a SNMPv2c en entornos corporativos?
   *Porque proporciona autenticación basada en hashes (HMAC-MD5/SHA) y cifrado de privacidad (DES/AES), mientras que v2c envía la comunidad en texto claro.*
