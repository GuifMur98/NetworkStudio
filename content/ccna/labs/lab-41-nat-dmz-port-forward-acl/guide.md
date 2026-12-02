# Publicación DMZ con Static NAT Port-Forwarding y ACL WAN

## Objetivos

- Publica un servicio TCP puerto 80 de un servidor interno mediante Static NAT Port Forwarding y protege la interfaz pública ISP con una ACL extendida restrictiva.
- Aplicar las configuraciones de arranque y validar conectividad de extremo a extremo.
- Verificar el comportamiento operativo mediante comandos de diagnóstico CLI y capturas PCAP.

## Topología

Dispositivos desplegados en GNS3: **EDGE-R1** (`vios-l3`), **ISP** (`vios-l3`), **SRV-DMZ** (`noble-linux`).

**Enlaces de interconexión:**
- `EDGE-R1` (puerto `0`) ↔ `ISP` (puerto `0`)
- `EDGE-R1` (puerto `1`) ↔ `SRV-DMZ` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `EDGE-R1` | `Gi0/0` | `203.0.113.2/30` | `—` |
| `EDGE-R1` | `Gi0/1` | `172.16.41.1/24` | `—` |
| `ISP` | `Gi0/0` | `203.0.113.1/30` | `—` |
| `SRV-DMZ` | `eth0` | `172.16.41.10/24` | `172.16.41.1` |

## Tareas

1. Configurar ip nat outside en Gi0/0 e ip nat inside en Gi0/1 de EDGE-R1.
2. Publicar 172.16.41.10:80 en 203.0.113.2:80 mediante 'ip nat inside source static tcp'.
3. Aplicar ACL de entrada WAN permitiendo únicamente TCP 80 hacia 203.0.113.2 y tráfico ICMP.

## Verificación

- En `EDGE-R1`: `show ip nat translations` (espera: `172.16.41.10:80`, `203.0.113.2:80`)
- En `EDGE-R1`: `show access-lists` (espera: `eq www`)

## Preguntas de repaso

- **¿Qué comando resume el estado principal del protocolo configurado en este laboratorio?** Utiliza los comandos de sección *Verificación* sobre cada equipo y compara las tablas activas.
- **¿Cómo aislarías un fallo si un host no alcanza el destino final?** Valida primero L1/L2 (interfaces `up/up`), luego tabla ARP, tabla de ruteo y finalmente políticas o ACLs aplicadas.
