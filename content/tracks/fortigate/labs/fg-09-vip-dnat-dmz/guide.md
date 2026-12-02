# Publicación Web en DMZ con Virtual IP (DNAT / Port Forwarding)

## Objetivos

- Publica un servidor web Linux en zona DMZ detrás de FortiGate usando Virtual IP con traducción de puerto 8080->80 y política WAN->DMZ sin SNAT.
- Aplicar las configuraciones de arranque y validar conectividad de extremo a extremo.
- Verificar el comportamiento operativo mediante comandos de diagnóstico CLI y capturas PCAP.

## Topología

Dispositivos desplegados en GNS3: **FGT1** (`fortigate`), **ISP-CLIENT** (`vios-l3`), **DMZ-SRV** (`noble-linux`).

**Enlaces de interconexión:**
- `FGT1` (puerto `0`) ↔ `ISP-CLIENT` (puerto `0`)
- `FGT1` (puerto `1`) ↔ `DMZ-SRV` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `FGT1` | `port1` | `203.0.113.2/30` | `—` |
| `FGT1` | `port2` | `172.16.50.1/24` | `—` |
| `ISP-CLIENT` | `Gi0/0` | `203.0.113.1/30` | `—` |
| `DMZ-SRV` | `eth0` | `172.16.50.10/24` | `172.16.50.1` |

## Tareas

1. Configurar port1 (WAN) y port2 (DMZ) en FGT1 con allowaccess apropiado.
2. Crear VIP 'VIP_DMZ_WEB' mapeando 203.0.113.2:8080 -> 172.16.50.10:80.
3. Crear política port1 -> port2 usando dstaddr VIP_DMZ_WEB sin SNAT.

## Verificación

- En `FGT1`: `show firewall vip` (espera: `VIP_DMZ_WEB`, `172.16.50.10`)
- En `FGT1`: `show firewall policy` (espera: `VIP_DMZ_WEB`)

## Preguntas de repaso

- **¿Qué comando resume el estado principal del protocolo configurado en este laboratorio?** Utiliza los comandos de sección *Verificación* sobre cada equipo y compara las tablas activas.
- **¿Cómo aislarías un fallo si un host no alcanza el destino final?** Valida primero L1/L2 (interfaces `up/up`), luego tabla ARP, tabla de ruteo y finalmente políticas o ACLs aplicadas.
