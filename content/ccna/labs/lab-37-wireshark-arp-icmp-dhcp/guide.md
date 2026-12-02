# Análisis Wireshark en Vivo: ARP, DHCP DORA, ICMP y DNS

## Objetivos

- Despliega router DHCP y clientes VPCS en GNS3, captura tramas en vivo desde NetworkStudio y verifica paquetes ARP Broadcast, intercambio DHCP DORA e ICMP.
- Aplicar las configuraciones de arranque y validar conectividad de extremo a extremo.
- Verificar el comportamiento operativo mediante comandos de diagnóstico CLI y capturas PCAP.

## Topología

Dispositivos desplegados en GNS3: **R1** (`vios-l3`), **SW1** (`vios-l2`), **PC1** (`vpcs`), **PC2** (`vpcs`).

**Enlaces de interconexión:**
- `R1` (puerto `0`) ↔ `SW1` (puerto `0`)
- `SW1` (puerto `1`) ↔ `PC1` (puerto `0`)
- `SW1` (puerto `2`) ↔ `PC2` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `R1` | `Gi0/0` | `192.168.37.1/24` | `—` |
| `PC1` | `Ethernet0` | `DHCP 192.168.37.0/24` | `192.168.37.1` |
| `PC2` | `Ethernet0` | `DHCP 192.168.37.0/24` | `192.168.37.1` |

## Tareas

1. Configurar Gi0/0 en R1 con 192.168.37.1/24 y levantar un pool DHCP POOL_LAN37.
2. Iniciar captura PCAP en el enlace R1 <-> SW1 desde el menú contextual de topología.
3. Ejecutar 'ip dhcp' en PC1 y PC2 y lanzar ping entre PC1 y PC2.
4. Inspeccionar las tramas ARP, DHCP DORA e ICMP capturadas en NetworkStudio.

## Verificación

- En `R1`: `show ip dhcp binding` (espera: `192.168.37.`)
- En `R1`: `show ip arp` (espera: `192.168.37.1`)
- En `PC1`: `show ip` (espera: `192.168.37.`)

## Preguntas de repaso

- **¿Qué comando resume el estado principal del protocolo configurado en este laboratorio?** Utiliza los comandos de sección *Verificación* sobre cada equipo y compara las tablas activas.
- **¿Cómo aislarías un fallo si un host no alcanza el destino final?** Valida primero L1/L2 (interfaces `up/up`), luego tabla ARP, tabla de ruteo y finalmente políticas o ACLs aplicadas.
