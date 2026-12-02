# Perfiles NGFW UTM: SSL Inspection, Application Control e IPS Sensor

## Objetivos

- Crea un perfil personalizado de Application Control, habilita un sensor IPS y aplica Certificate Inspection en una política saliente FortiGate.
- Aplicar las configuraciones de arranque y validar conectividad de extremo a extremo.
- Verificar el comportamiento operativo mediante comandos de diagnóstico CLI y capturas PCAP.

## Topología

Dispositivos desplegados en GNS3: **FGT1** (`fortigate`), **LAN-PC** (`vpcs`), **WAN-R** (`vios-l3`).

**Enlaces de interconexión:**
- `FGT1` (puerto `0`) ↔ `WAN-R` (puerto `0`)
- `FGT1` (puerto `1`) ↔ `LAN-PC` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `FGT1` | `port1` | `198.51.100.2/30` | `—` |
| `FGT1` | `port2` | `192.168.11.1/24` | `—` |
| `WAN-R` | `Gi0/0` | `198.51.100.1/30` | `—` |
| `LAN-PC` | `Ethernet0` | `192.168.11.10/24` | `192.168.11.1` |

## Tareas

1. Crear sensor IPS personalizado IPS_NOC y Application Control APP_CORP en FGT1.
2. Aplicar ambos perfiles junto a 'certificate-inspection' y 'set utm-status enable' en política port2 -> port1.

## Verificación

- En `FGT1`: `show firewall policy` (espera: `utm-status enable`, `certificate-inspection`)
- En `FGT1`: `show ips sensor` (espera: `IPS_NOC`)

## Preguntas de repaso

- **¿Qué comando resume el estado principal del protocolo configurado en este laboratorio?** Utiliza los comandos de sección *Verificación* sobre cada equipo y compara las tablas activas.
- **¿Cómo aislarías un fallo si un host no alcanza el destino final?** Valida primero L1/L2 (interfaces `up/up`), luego tabla ARP, tabla de ruteo y finalmente políticas o ACLs aplicadas.
