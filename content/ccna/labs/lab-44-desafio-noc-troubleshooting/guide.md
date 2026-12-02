# Desafío NOC Troubleshooting: Aislamiento y Reparación Multi-Capa

## Objetivos

- Resuelve fallos combinados de Capa 2 (VLAN/Trunk), OSPF (timers/passive-interface) y ACLs de retorno para restablecer la conectividad entre PC1 y el servidor Loopback en R2.
- Aplicar las configuraciones de arranque y validar conectividad de extremo a extremo.
- Verificar el comportamiento operativo mediante comandos de diagnóstico CLI y capturas PCAP.

## Topología

Dispositivos desplegados en GNS3: **SW1** (`vios-l2`), **R1** (`vios-l3`), **R2** (`vios-l3`), **PC1** (`vpcs`).

**Enlaces de interconexión:**
- `PC1` (puerto `0`) ↔ `SW1` (puerto `1`)
- `SW1` (puerto `0`) ↔ `R1` (puerto `0`)
- `R1` (puerto `1`) ↔ `R2` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `R1` | `Gi0/0.10` | `192.168.10.1/24` | `—` |
| `R1` | `Gi0/1` | `10.0.12.1/30` | `—` |
| `R2` | `Gi0/0` | `10.0.12.2/30` | `—` |
| `R2` | `Loopback0` | `172.16.99.1/32` | `—` |
| `PC1` | `Ethernet0` | `192.168.10.10/24` | `192.168.10.1` |

## Tareas

1. Configurar VLAN 10 en SW1 (Gi0/1 access vlan 10, Gi0/0 trunk dot1q hacia R1).
2. Diagnosticar y corregir por qué R1 y R2 no forman adyacencia OSPF (revisa timers Hello/Dead en Gi0/1 de R1).
3. Verificar con 'show ip route ospf' que R1 aprende 172.16.99.1/32 y hacer ping desde PC1 hacia 172.16.99.1.

## Verificación

- En `SW1`: `show interfaces trunk` (espera: `Gi0/0`, `802.1q`)
- En `R1`: `show ip ospf neighbor` (espera: `FULL`)
- En `R1`: `show ip route ospf` (espera: `172.16.99.1`)

## Preguntas de repaso

- **¿Qué comando resume el estado principal del protocolo configurado en este laboratorio?** Utiliza los comandos de sección *Verificación* sobre cada equipo y compara las tablas activas.
- **¿Cómo aislarías un fallo si un host no alcanza el destino final?** Valida primero L1/L2 (interfaces `up/up`), luego tabla ARP, tabla de ruteo y finalmente políticas o ACLs aplicadas.
