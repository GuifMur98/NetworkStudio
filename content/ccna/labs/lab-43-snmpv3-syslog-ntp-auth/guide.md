# Telemetría NOC: SNMPv3 AuthPriv, NTP Autenticado y Syslog Timestamp

## Objetivos

- Configura un servidor de tiempo NTP con llave MD5 autenticada entre R1 y R2, habilita monitoreo cifrado SNMPv3 AuthPriv (SHA + AES) y registros Syslog con fecha exacta.
- Aplicar las configuraciones de arranque y validar conectividad de extremo a extremo.
- Verificar el comportamiento operativo mediante comandos de diagnóstico CLI y capturas PCAP.

## Topología

Dispositivos desplegados en GNS3: **R1-CLIENT** (`vios-l3`), **R2-NTPSRV** (`vios-l3`).

**Enlaces de interconexión:**
- `R1-CLIENT` (puerto `0`) ↔ `R2-NTPSRV` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `R1-CLIENT` | `Gi0/0` | `10.99.0.2/30` | `—` |
| `R2-NTPSRV` | `Gi0/0` | `10.99.0.1/30` | `—` |

## Tareas

1. Configurar R2-NTPSRV como 'ntp master 3' con clave autenticada ID 10 MD5 NtpClave2026.
2. Sincronizar R1-CLIENT contra 10.99.0.1 usando ntp authenticate y ntp trusted-key 10.
3. Configurar grupo SNMPv3 NOC_PRIV (priv) y usuario ADMIN_NOC auth sha / priv aes 128 en R1-CLIENT.
4. Habilitar service timestamps log datetime msec localtime y logging buffered 32768.

## Verificación

- En `R1-CLIENT`: `show ntp status` (espera: `Clock is synchronized`)
- En `R1-CLIENT`: `show snmp user` (espera: `ADMIN_NOC`, `NOC_PRIV`)
- En `R1-CLIENT`: `show running-config | include timestamps` (espera: `datetime msec`)

## Preguntas de repaso

- **¿Qué comando resume el estado principal del protocolo configurado en este laboratorio?** Utiliza los comandos de sección *Verificación* sobre cada equipo y compara las tablas activas.
- **¿Cómo aislarías un fallo si un host no alcanza el destino final?** Valida primero L1/L2 (interfaces `up/up`), luego tabla ARP, tabla de ruteo y finalmente políticas o ACLs aplicadas.
