# Integrador Multi-Vendor: FortiGate ↔ Cisco IOS IPsec IKEv2

## Objetivos

- Despliega un túnel VPN cifrado IKEv2 interoperando entre FortiGate (Route-Based) y un router Cisco IOS (VTI) sin NAT y verificando intercambio de paquetes cifrados.
- Aplicar configuraciones CLI de nivel profesional y validar tablas de control/estado.
- Diagnosticar posibles asimetrías o bloqueos mediante comandos `show` / `diagnose` / `ss`.

## Topología

Equipos en GNS3: **FGT-HQ** (`fortigate`), **ISP** (`vios-l3`), **R-SITE** (`vios-l3`).

**Enlaces:**
- `FGT-HQ` (puerto `0`) ↔ `ISP` (puerto `0`)
- `ISP` (puerto `1`) ↔ `R-SITE` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `FGT-HQ` | `port1` | `203.0.113.2/30` | `—` |
| `FGT-HQ` | `port2` | `10.25.1.1/24` | `—` |
| `R-SITE` | `Gi0/0` | `198.51.100.2/30` | `—` |
| `R-SITE` | `Loopback0` | `10.25.2.1/24` | `—` |

## Tareas

1. Configurar VPN IPsec Phase1/Phase2 en FGT-HQ con 'set ike-version 2' y PSK.
2. Configurar propuesta/perfil crypto ikev2 y Tunnel0 VTI en R-SITE apuntando a 203.0.113.2.
3. Validar políticas sin NAT en FGT-HQ y tráfico cifrado activo.

## Verificación

- En `R-SITE`: `show crypto ikev2 sa` (espera: `READY`)
- En `FGT-HQ`: `diagnose vpn ike gateway list` (espera: `198.51.100.2`)

## Preguntas de repaso

- **¿Qué comandos validan que el plano de control convergió correctamente?** Revisa las salidas indicadas en la sección de Verificación.
- **¿Cómo comprobarías tráfico real de extremo a extremo?** Inicia captura PCAP en el enlace troncal o ejecuta `ping` / `traceroute` / `curl` entre extremos.
