# MP-BGP IPv6 Unicast (Address-Family IPv6) sobre Dual-Stack

## Objetivos

- Implementa address-family ipv6 unicast en MP-BGP intercambiando prefijos globales IPv6 entre dos sistemas autónomos mediante route-maps con next-hop IPv6 válido.
- Aplicar configuraciones CLI de nivel profesional y validar tablas de control/estado.
- Diagnosticar posibles asimetrías o bloqueos mediante comandos `show` / `diagnose` / `ss`.

## Topología

Equipos en GNS3: **R1-AS100** (`vios-l3`), **R2-AS200** (`vios-l3`).

**Enlaces:**
- `R1-AS100` (puerto `0`) ↔ `R2-AS200` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `R1-AS100` | `Gi0/0` | `2001:DB8:12::1/64` | `—` |
| `R1-AS100` | `Loopback0` | `2001:DB8:100::1/64` | `—` |
| `R2-AS200` | `Gi0/0` | `2001:DB8:12::2/64` | `—` |
| `R2-AS200` | `Loopback0` | `2001:DB8:200::1/64` | `—` |

## Tareas

1. Habilitar ipv6 unicast-routing en R1-AS100 y R2-AS200.
2. Definir BGP router-id IPv4 explícito y activar address-family ipv6 unicast sobre peering IPv6 directo.
3. Anunciar Loopback0 en ambos equipos y comprobar rutas BGP IPv6.

## Verificación

- En `R1-AS100`: `show bgp ipv6 unicast summary` (espera: `2001:DB8:12::2`)
- En `R1-AS100`: `show ipv6 route bgp` (espera: `2001:DB8:200::/64`)

## Preguntas de repaso

- **¿Qué comandos validan que el plano de control convergió correctamente?** Revisa las salidas indicadas en la sección de Verificación.
- **¿Cómo comprobarías tráfico real de extremo a extremo?** Inicia captura PCAP en el enlace troncal o ejecuta `ping` / `traceroute` / `curl` entre extremos.
