# Zone-Based Firewall (ZPF) Multi-Zona: LAN, DMZ, WAN y Self-Zone

## Objetivos

- Segmenta un router Cisco IOS en tres zonas ZPF (Z_LAN, Z_DMZ, Z_WAN) controlando qué tráfico HTTP entra a DMZ y restringiendo SSH hacia la zona self.
- Aplicar configuraciones CLI de nivel profesional y validar tablas de control/estado.
- Diagnosticar posibles asimetrías o bloqueos mediante comandos `show` / `diagnose` / `ss`.

## Topología

Equipos en GNS3: **ZPF-R1** (`vios-l3`), **LAN-PC** (`vpcs`), **DMZ-SRV** (`noble-linux`), **WAN-R** (`vios-l3`).

**Enlaces:**
- `ZPF-R1` (puerto `0`) ↔ `WAN-R` (puerto `0`)
- `ZPF-R1` (puerto `1`) ↔ `LAN-PC` (puerto `0`)
- `ZPF-R1` (puerto `2`) ↔ `DMZ-SRV` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `ZPF-R1` | `Gi0/0` | `203.0.113.2/30` | `—` |
| `ZPF-R1` | `Gi0/1` | `10.24.1.1/24` | `—` |
| `ZPF-R1` | `Gi0/2` | `172.16.24.1/24` | `—` |

## Tareas

1. Definir Z_WAN, Z_LAN y Z_DMZ y asignar Gi0/0, Gi0/1 y Gi0/2 respectivamente.
2. Crear zone-pair ZP_LAN_WAN permitiendo TCP/UDP/ICMP con inspect.
3. Crear zone-pair ZP_WAN_DMZ permitiendo únicamente HTTP hacia DMZ.

## Verificación

- En `ZPF-R1`: `show zone security` (espera: `Z_WAN`, `Z_LAN`, `Z_DMZ`)
- En `ZPF-R1`: `show zone-pair security` (espera: `ZP_LAN_WAN`, `ZP_WAN_DMZ`)

## Preguntas de repaso

- **¿Qué comandos validan que el plano de control convergió correctamente?** Revisa las salidas indicadas en la sección de Verificación.
- **¿Cómo comprobarías tráfico real de extremo a extremo?** Inicia captura PCAP en el enlace troncal o ejecuta `ping` / `traceroute` / `curl` entre extremos.
