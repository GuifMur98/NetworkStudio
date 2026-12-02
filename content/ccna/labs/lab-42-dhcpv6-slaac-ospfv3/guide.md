# DHCPv6 Stateless (SLAAC + RDNSS) + OSPFv3 y RA Guard

## Objetivos

- Implementa autoconfiguración SLAAC combinada con DHCPv6 Stateless (O-flag) para parámetros DNS, enruta prefijos IPv6 vía OSPFv3 y protege puertos de switch con RA Guard.
- Aplicar las configuraciones de arranque y validar conectividad de extremo a extremo.
- Verificar el comportamiento operativo mediante comandos de diagnóstico CLI y capturas PCAP.

## Topología

Dispositivos desplegados en GNS3: **R1** (`vios-l3`), **R2** (`vios-l3`), **SW1** (`vios-l2`).

**Enlaces de interconexión:**
- `R1` (puerto `0`) ↔ `R2` (puerto `0`)
- `R1` (puerto `1`) ↔ `SW1` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `R1` | `Gi0/0` | `2001:DB8:12::1/64` | `—` |
| `R1` | `Gi0/1` | `2001:DB8:10::1/64` | `—` |
| `R2` | `Gi0/0` | `2001:DB8:12::2/64` | `—` |
| `R2` | `Loopback0` | `2001:DB8:200::1/64` | `—` |

## Tareas

1. Activar 'ipv6 unicast-routing' y configurar OSPFv3 (proceso 1, área 0) entre R1 y R2.
2. Crear un pool DHCPv6 stateless DNS_V6 y activar 'ipv6 nd other-config-flag' en Gi0/1 de R1.
3. Configurar política 'ipv6 nd raguard policy HOST_POL' en SW1.

## Verificación

- En `R1`: `show ipv6 ospf neighbor` (espera: `FULL`)
- En `R1`: `show ipv6 route ospf` (espera: `2001:DB8:200::/64`)
- En `R1`: `show ipv6 interface GigabitEthernet0/1` (espera: `Other stateful configuration`)

## Preguntas de repaso

- **¿Qué comando resume el estado principal del protocolo configurado en este laboratorio?** Utiliza los comandos de sección *Verificación* sobre cada equipo y compara las tablas activas.
- **¿Cómo aislarías un fallo si un host no alcanza el destino final?** Valida primero L1/L2 (interfaces `up/up`), luego tabla ARP, tabla de ruteo y finalmente políticas o ACLs aplicadas.
