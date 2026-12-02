# Troubleshooting CLI Avanzado: Packet Sniffer, Debug Flow y Sesiones

## Objetivos

- Aísla un fallo simulado de política faltante o RPF en FortiGate utilizando 'diagnose sniffer packet', 'diagnose debug flow' y tabla de sesiones.
- Aplicar las configuraciones de arranque y validar conectividad de extremo a extremo.
- Verificar el comportamiento operativo mediante comandos de diagnóstico CLI y capturas PCAP.

## Topología

Dispositivos desplegados en GNS3: **FGT1** (`fortigate`), **PC1** (`vpcs`), **R-REM** (`vios-l3`).

**Enlaces de interconexión:**
- `FGT1` (puerto `0`) ↔ `R-REM` (puerto `0`)
- `FGT1` (puerto `1`) ↔ `PC1` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `FGT1` | `port1` | `10.0.13.1/30` | `—` |
| `FGT1` | `port2` | `192.168.13.1/24` | `—` |
| `R-REM` | `Gi0/0` | `10.0.13.2/30` | `—` |
| `PC1` | `Ethernet0` | `192.168.13.10/24` | `192.168.13.1` |

## Tareas

1. Configurar interfaces y ruta hacia 10.0.13.0/30 sin política todavía para observar el drop con debug flow.
2. Ejecutar 'diagnose debug flow filter addr 192.168.13.10' y comprobar el mensaje policy 0 drop al lanzar ping desde PC1.
3. Crear la política ALLOW port2 -> port1 con NAT habilitado y verificar flujo permitido.

## Verificación

- En `FGT1`: `show firewall policy` (espera: `set action accept`, `port2`, `port1`)
- En `FGT1`: `get router info routing-table all` (espera: `192.168.13.0/24`)

## Preguntas de repaso

- **¿Qué comando resume el estado principal del protocolo configurado en este laboratorio?** Utiliza los comandos de sección *Verificación* sobre cada equipo y compara las tablas activas.
- **¿Cómo aislarías un fallo si un host no alcanza el destino final?** Valida primero L1/L2 (interfaces `up/up`), luego tabla ARP, tabla de ruteo y finalmente políticas o ACLs aplicadas.
