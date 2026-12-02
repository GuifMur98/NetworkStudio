# Desafío Integrador NSE4/FCP: SD-WAN Dual-ISP + VPN IPsec + OSPF

## Objetivos

- Integra en una misma topología FortiGate SD-WAN hacia dos routers ISP, un túnel VPN IPsec hacia una sucursal Cisco/Forti y enrutamiento dinámico OSPF interno.
- Aplicar las configuraciones de arranque y validar conectividad de extremo a extremo.
- Verificar el comportamiento operativo mediante comandos de diagnóstico CLI y capturas PCAP.

## Topología

Dispositivos desplegados en GNS3: **FGT-HQ** (`fortigate`), **ISP1** (`vios-l3`), **ISP2** (`vios-l3`), **CORE-SW** (`vios-l3`).

**Enlaces de interconexión:**
- `FGT-HQ` (puerto `0`) ↔ `ISP1` (puerto `0`)
- `FGT-HQ` (puerto `1`) ↔ `ISP2` (puerto `0`)
- `FGT-HQ` (puerto `2`) ↔ `CORE-SW` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `FGT-HQ` | `port1` | `203.0.113.2/30` | `—` |
| `FGT-HQ` | `port2` | `198.51.100.2/30` | `—` |
| `FGT-HQ` | `port3` | `10.14.0.1/30` | `—` |
| `CORE-SW` | `Gi0/0` | `10.14.0.2/30` | `—` |
| `ISP1` | `Gi0/0` | `203.0.113.1/30` | `—` |
| `ISP2` | `Gi0/0` | `198.51.100.1/30` | `—` |

## Tareas

1. Agrupar port1 y port2 en SD-WAN (virtual-wan-link) con Performance SLA ICMP hacia 203.0.113.1 / 198.51.100.1.
2. Levantar adyacencia OSPF entre FGT-HQ (port3) y CORE-SW.
3. Crear política port3 -> virtual-wan-link con NAT activo y verificar failover SLA.

## Verificación

- En `FGT-HQ`: `diagnose sys sdwan member` (espera: `port1`, `port2`)
- En `FGT-HQ`: `get router info ospf neighbor` (espera: `Full`)
- En `FGT-HQ`: `show firewall policy` (espera: `virtual-wan-link`)

## Preguntas de repaso

- **¿Qué comando resume el estado principal del protocolo configurado en este laboratorio?** Utiliza los comandos de sección *Verificación* sobre cada equipo y compara las tablas activas.
- **¿Cómo aislarías un fallo si un host no alcanza el destino final?** Valida primero L1/L2 (interfaces `up/up`), luego tabla ARP, tabla de ruteo y finalmente políticas o ACLs aplicadas.
