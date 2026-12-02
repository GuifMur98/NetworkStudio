# Tríada Defensiva L2: DHCP Snooping + DAI + IP Source Guard

## Objetivos

- Implementa protección completa contra Rogue DHCP, ARP Spoofing e IP Spoofing en puertos de acceso del switch corporativo.
- Aplicar configuraciones CLI de nivel profesional y validar tablas de control/estado.
- Diagnosticar posibles asimetrías o bloqueos mediante comandos `show` / `diagnose` / `ss`.

## Topología

Equipos en GNS3: **SW-SEC** (`vios-l2`), **R-DHCP** (`vios-l3`), **PC1** (`vpcs`).

**Enlaces:**
- `SW-SEC` (puerto `0`) ↔ `R-DHCP` (puerto `0`)
- `SW-SEC` (puerto `1`) ↔ `PC1` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `R-DHCP` | `Gi0/0` | `10.23.0.1/24` | `—` |
| `PC1` | `Ethernet0` | `DHCP 10.23.0.0/24` | `10.23.0.1` |

## Tareas

1. Configurar pool DHCP en R-DHCP y habilitar 'ip dhcp snooping vlan 1' (+ no ip dhcp snooping information option) en SW-SEC.
2. Marcar Gi0/0 como 'ip dhcp snooping trust' e 'ip arp inspection trust'.
3. Habilitar 'ip arp inspection vlan 1' e 'ip verify source' en Gi0/1.

## Verificación

- En `SW-SEC`: `show ip dhcp snooping` (espera: `Switch DHCP snooping is enabled`, `Gi0/0`)
- En `SW-SEC`: `show ip arp inspection` (espera: `Vlan : 1`, `Enabled`)
- En `SW-SEC`: `show ip verify source` (espera: `Gi0/1`)

## Preguntas de repaso

- **¿Qué comandos validan que el plano de control convergió correctamente?** Revisa las salidas indicadas en la sección de Verificación.
- **¿Cómo comprobarías tráfico real de extremo a extremo?** Inicia captura PCAP en el enlace troncal o ejecuta `ping` / `traceroute` / `curl` entre extremos.
