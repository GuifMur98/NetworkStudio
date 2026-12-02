# Enrutamiento eBGP en FortiGate hacia ISP Cisco IOS

## Objetivos

- Establece sesión eBGP entre FortiGate (AS 65100) y un router ISP Cisco IOS (AS 65001), anunciando el prefijo LAN corporativo y validando intercambio de prefijos.
- Aplicar las configuraciones de arranque y validar conectividad de extremo a extremo.
- Verificar el comportamiento operativo mediante comandos de diagnóstico CLI y capturas PCAP.

## Topología

Dispositivos desplegados en GNS3: **FGT1** (`fortigate`), **ISP-R1** (`vios-l3`).

**Enlaces de interconexión:**
- `FGT1` (puerto `0`) ↔ `ISP-R1` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `FGT1` | `port1` | `203.0.113.2/30` | `—` |
| `FGT1` | `port2` | `10.100.1.1/24` | `—` |
| `ISP-R1` | `Gi0/0` | `203.0.113.1/30` | `—` |
| `ISP-R1` | `Loopback0` | `198.51.100.1/24` | `—` |

## Tareas

1. Configurar port1 WAN y port2 LAN en FGT1.
2. Configurar router bgp 65001 en ISP-R1 anunciando 198.51.100.0/24.
3. Configurar router bgp AS 65100 en FGT1 anunciando 10.100.1.0/24.

## Verificación

- En `FGT1`: `get router info bgp summary` (espera: `203.0.113.1`, `65001`)
- En `ISP-R1`: `show ip bgp` (espera: `10.100.1.0`)

## Preguntas de repaso

- **¿Qué comando resume el estado principal del protocolo configurado en este laboratorio?** Utiliza los comandos de sección *Verificación* sobre cada equipo y compara las tablas activas.
- **¿Cómo aislarías un fallo si un host no alcanza el destino final?** Valida primero L1/L2 (interfaces `up/up`), luego tabla ARP, tabla de ruteo y finalmente políticas o ACLs aplicadas.
