# EIGRP Avanzado: Stub Router, Variance y Sumarización Manual

## Objetivos

- Optimiza consultas DUAL SIA en sucursales declarando R3 como EIGRP Stub, balancea carga desigual con Variance y resume múltiples Loopbacks hacia el Core.
- Aplicar las configuraciones de arranque y validar conectividad de extremo a extremo.
- Verificar el comportamiento operativo mediante comandos de diagnóstico CLI y capturas PCAP.

## Topología

Dispositivos desplegados en GNS3: **CORE** (`vios-l3`), **DIST** (`vios-l3`), **BRANCH** (`vios-l3`).

**Enlaces de interconexión:**
- `CORE` (puerto `0`) ↔ `DIST` (puerto `0`)
- `DIST` (puerto `1`) ↔ `BRANCH` (puerto `0`)
- `CORE` (puerto `1`) ↔ `BRANCH` (puerto `1`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `CORE` | `Gi0/0` | `10.1.1.1/30` | `—` |
| `CORE` | `Gi0/1` | `10.1.2.1/30` | `—` |
| `DIST` | `Gi0/0` | `10.1.1.2/30` | `—` |
| `DIST` | `Gi0/1` | `10.1.3.1/30` | `—` |
| `BRANCH` | `Gi0/0` | `10.1.3.2/30` | `—` |
| `BRANCH` | `Gi0/1` | `10.1.2.2/30` | `—` |
| `BRANCH` | `Loopback1` | `172.20.0.1/24` | `—` |
| `BRANCH` | `Loopback2` | `172.20.1.1/24` | `—` |

## Tareas

1. Configurar EIGRP AS 100 entre CORE, DIST y BRANCH con no auto-summary.
2. Declarar BRANCH como 'eigrp stub connected summary'.
3. Configurar sumarización manual 'ip summary-address eigrp 100 172.20.0.0 255.255.252.0' hacia CORE y DIST.
4. Habilitar balanceo desigual 'variance 2' en CORE.

## Verificación

- En `CORE`: `show ip eigrp neighbors detail` (espera: `Stub Peer Advertising`)
- En `CORE`: `show ip route eigrp` (espera: `172.20.0.0/22`)
- En `CORE`: `show ip protocols` (espera: `maximum variance is 2`)

## Preguntas de repaso

- **¿Qué comando resume el estado principal del protocolo configurado en este laboratorio?** Utiliza los comandos de sección *Verificación* sobre cada equipo y compara las tablas activas.
- **¿Cómo aislarías un fallo si un host no alcanza el destino final?** Valida primero L1/L2 (interfaces `up/up`), luego tabla ARP, tabla de ruteo y finalmente políticas o ACLs aplicadas.
