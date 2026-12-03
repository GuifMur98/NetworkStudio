# Kali L2 Attack vs Defense: ARP Spoofing MitM frente a DHCP Snooping y DAI

## Objetivos
- Simula suplantación ARP entre un cliente y su router dentro del segmento LAN y neutraliza el vector activando DHCP Snooping y Dynamic ARP Inspection (DAI) en SW1.
- Configurar, verificar y validar por CLI los resultados exigidos (avanzado · ~45 min).
- Recursos recomendados en GNS3: **1 – 2 GB RAM**.

## Topología
**R-GW** (`vios-l3`), **SW1** (`vios-l2`), **KALI-AUD** (`ubuntu-wireless-24-04-202604`), **VICTIM-PC** (`vpcs`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| R-GW | `Gi0/0` | `10.88.10.1/24` | — |
| KALI-AUD | `ens3` | `10.88.10.50/24` | 10.88.10.1 |
| VICTIM-PC | `eth0` | `10.88.10.10/24` | 10.88.10.1 |

## Tareas
1. Configura VLAN 10 y el servidor DHCP en R-GW (`10.88.10.0/24`) para VICTIM-PC.
2. Habilita `ip dhcp snooping`, `ip dhcp snooping vlan 10` e `ip arp inspection vlan 10` en SW1.
3. Marca el uplink Gi0/0 (hacia R-GW) con `ip dhcp snooping trust` e `ip arp inspection trust` dejando Gi0/1 (KALI-AUD) untrusted.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **SW1**: `show ip arp inspection vlan 10` *(50 pts)*
- **SW1**: `show running-config interface GigabitEthernet0/0` *(50 pts)*
