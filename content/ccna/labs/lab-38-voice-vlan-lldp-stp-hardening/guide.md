# Voice VLAN, LLDP-MED, PortFast y BPDU Guard en Acceso Campus

## Objetivos

- Configura VLAN 10 (Datos), VLAN 20 (Voz), habilita LLDP globalmente y protege puertos de usuario con Spanning-Tree PortFast y BPDU Guard.
- Aplicar las configuraciones de arranque y validar conectividad de extremo a extremo.
- Verificar el comportamiento operativo mediante comandos de diagnóstico CLI y capturas PCAP.

## Topología

Dispositivos desplegados en GNS3: **SW1** (`vios-l2`), **R1** (`vios-l3`), **PC1** (`vpcs`), **PC2** (`vpcs`).

**Enlaces de interconexión:**
- `SW1` (puerto `0`) ↔ `R1` (puerto `0`)
- `SW1` (puerto `1`) ↔ `PC1` (puerto `0`)
- `SW1` (puerto `2`) ↔ `PC2` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `R1` | `Gi0/0.10` | `10.10.10.1/24` | `—` |
| `R1` | `Gi0/0.20` | `10.10.20.1/24` | `—` |
| `PC1` | `Ethernet0` | `10.10.10.10/24` | `10.10.10.1` |
| `PC2` | `Ethernet0` | `10.10.20.10/24` | `10.10.20.1` |

## Tareas

1. Crear VLAN 10 (DATOS) y VLAN 20 (VOZ) en SW1 y habilitar 'lldp run'.
2. Configurar Gi0/1 en SW1 con access vlan 10, voice vlan 20, spanning-tree portfast y bpduguard enable.
3. Configurar Gi0/0 como trunk 802.1Q hacia R1 (Router-on-a-Stick) y levantar subinterfaces .10 y .20 en R1.

## Verificación

- En `SW1`: `show interfaces GigabitEthernet0/1 switchport` (espera: `10 (DATOS)`, `20 (VOZ)`)
- En `SW1`: `show lldp` (espera: `Status: ACTIVE`)
- En `SW1`: `show spanning-tree interface GigabitEthernet0/1 detail` (espera: `portfast`, `Bpdu guard`)

## Preguntas de repaso

- **¿Qué comando resume el estado principal del protocolo configurado en este laboratorio?** Utiliza los comandos de sección *Verificación* sobre cada equipo y compara las tablas activas.
- **¿Cómo aislarías un fallo si un host no alcanza el destino final?** Valida primero L1/L2 (interfaces `up/up`), luego tabla ARP, tabla de ruteo y finalmente políticas o ACLs aplicadas.
