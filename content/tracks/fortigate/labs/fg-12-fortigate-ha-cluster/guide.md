# Cluster Alta Disponibilidad FortiGate FGCP Active-Passive

## Objetivos

- Despliega dos instancias FortiGate en GNS3 configurando enlaces Heartbeat dedicados, prioridades diferenciadas, port-monitoring y sincronización de estado FGCP.
- Aplicar las configuraciones de arranque y validar conectividad de extremo a extremo.
- Verificar el comportamiento operativo mediante comandos de diagnóstico CLI y capturas PCAP.

## Topología

Dispositivos desplegados en GNS3: **FGT-PRI** (`fortigate`), **FGT-SEC** (`fortigate`), **LAN-SW** (`vios-l2`).

**Enlaces de interconexión:**
- `FGT-PRI` (puerto `3`) ↔ `FGT-SEC` (puerto `3`)
- `FGT-PRI` (puerto `1`) ↔ `LAN-SW` (puerto `0`)
- `FGT-SEC` (puerto `1`) ↔ `LAN-SW` (puerto `1`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `FGT-PRI` | `port2` | `10.50.0.1/24` | `—` |
| `FGT-SEC` | `port2` | `10.50.0.1/24 (HA Sync)` | `—` |

## Tareas

1. Configurar modo HA a-p con group-id 20, hbdev port4 y session-pickup enable en ambos FortiGate.
2. Definir priority 200 en FGT-PRI y priority 100 en FGT-SEC.
3. Verificar estado del cluster mediante 'get system ha status'.

## Verificación

- En `FGT-PRI`: `get system ha status` (espera: `HA Health Status`, `Active-Passive`)
- En `FGT-PRI`: `show system ha` (espera: `group-id 20`, `session-pickup enable`)

## Preguntas de repaso

- **¿Qué comando resume el estado principal del protocolo configurado en este laboratorio?** Utiliza los comandos de sección *Verificación* sobre cada equipo y compara las tablas activas.
- **¿Cómo aislarías un fallo si un host no alcanza el destino final?** Valida primero L1/L2 (interfaces `up/up`), luego tabla ARP, tabla de ruteo y finalmente políticas o ACLs aplicadas.
