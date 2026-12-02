# OSPFv2 con Autenticación MD5, Reference-Bandwidth y Passive-Interface

## Objetivos

- Asegura adyacencias OSPFv2 mediante llaves MD5 por área/interfaz, silencia interfaces LAN con passive-interface default y calibra costos con reference-bandwidth 10000.
- Aplicar las configuraciones de arranque y validar conectividad de extremo a extremo.
- Verificar el comportamiento operativo mediante comandos de diagnóstico CLI y capturas PCAP.

## Topología

Dispositivos desplegados en GNS3: **R1** (`vios-l3`), **R2** (`vios-l3`), **PC1** (`vpcs`), **PC2** (`vpcs`).

**Enlaces de interconexión:**
- `R1` (puerto `0`) ↔ `R2` (puerto `0`)
- `R1` (puerto `1`) ↔ `PC1` (puerto `0`)
- `R2` (puerto `1`) ↔ `PC2` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `R1` | `Gi0/0` | `10.0.12.1/30` | `—` |
| `R1` | `Gi0/1` | `192.168.1.1/24` | `—` |
| `R2` | `Gi0/0` | `10.0.12.2/30` | `—` |
| `R2` | `Gi0/1` | `192.168.2.1/24` | `—` |

## Tareas

1. Activar OSPFv2 Área 0 entre R1 y R2 usando passive-interface default y no passive-interface Gi0/0.
2. Configurar auto-cost reference-bandwidth 10000 en ambos routers.
3. Habilitar autenticación MD5 OSPF ('ip ospf authentication message-digest' e 'ip ospf message-digest-key 1 md5 OspfClave2026').

## Verificación

- En `R1`: `show ip ospf neighbor` (espera: `FULL`)
- En `R1`: `show ip ospf interface GigabitEthernet0/0` (espera: `Cryptographic authentication enabled`)
- En `R1`: `show ip route ospf` (espera: `192.168.2.0`)

## Preguntas de repaso

- **¿Qué comando resume el estado principal del protocolo configurado en este laboratorio?** Utiliza los comandos de sección *Verificación* sobre cada equipo y compara las tablas activas.
- **¿Cómo aislarías un fallo si un host no alcanza el destino final?** Valida primero L1/L2 (interfaces `up/up`), luego tabla ARP, tabla de ruteo y finalmente políticas o ACLs aplicadas.
