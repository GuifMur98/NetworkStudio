# VPN IPsec Site-to-Site Multi-Vendor: Cisco ASAv ↔ Cisco IOS (vios-l3)

## Objetivos

- Interconecta una sede protegida por Cisco ASAv con una sucursal Cisco IOS mediante un túnel IPsec Crypto-Map con bypass de NAT (NAT Exempt).
- Aplicar configuraciones CLI de nivel profesional y validar tablas de control/estado.
- Diagnosticar posibles asimetrías o bloqueos mediante comandos `show` / `diagnose` / `ss`.

## Topología

Equipos en GNS3: **ASA-HQ** (`asav`), **ISP** (`vios-l3`), **R-BRANCH** (`vios-l3`).

**Enlaces:**
- `ASA-HQ` (puerto `0`) ↔ `ISP` (puerto `0`)
- `ISP` (puerto `1`) ↔ `R-BRANCH` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `ASA-HQ` | `Gi0/0` | `203.0.113.2/30` | `—` |
| `ISP` | `Gi0/0` | `203.0.113.1/30` | `—` |
| `ISP` | `Gi0/1` | `198.51.100.1/30` | `—` |
| `R-BRANCH` | `Gi0/0` | `198.51.100.2/30` | `—` |
| `R-BRANCH` | `Loopback0` | `10.22.0.1/24` | `—` |

## Tareas

1. Asegurar alcanzabilidad WAN vía ISP entre 203.0.113.2 y 198.51.100.2.
2. Configurar política IKEv1/IKEv2 (AES-256, SHA, DH14) y tunnel-group PSK en ASA-HQ.
3. Configurar crypto isakmp/ipsec crypto-map espejo en R-BRANCH y validar SAs establecidas.

## Verificación

- En `ASA-HQ`: `show crypto ikev1 sa` (espera: `IKE`)
- En `R-BRANCH`: `show crypto map` (espera: `10.22.0.0`, `203.0.113.2`)

## Preguntas de repaso

- **¿Qué comandos validan que el plano de control convergió correctamente?** Revisa las salidas indicadas en la sección de Verificación.
- **¿Cómo comprobarías tráfico real de extremo a extremo?** Inicia captura PCAP en el enlace troncal o ejecuta `ping` / `traceroute` / `curl` entre extremos.
