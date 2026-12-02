# Blue Team vs Red Team: Detección Nmap, ACL de Bloqueo y Re-Test

## Objetivos

- Escanea un servidor expuesto a través de un router Cisco desde un host auditor Linux, implementa ACL restrictiva y VTY SSHv2-only en Cisco y confirma cierre mediante re-escaneo.
- Aplicar configuraciones CLI de nivel profesional y validar tablas de control/estado.
- Diagnosticar posibles asimetrías o bloqueos mediante comandos `show` / `diagnose` / `ss`.

## Topología

Equipos en GNS3: **AUDITOR** (`noble-linux`), **FW-R1** (`vios-l3`), **APP-SRV** (`noble-linux`).

**Enlaces:**
- `AUDITOR` (puerto `0`) ↔ `FW-R1` (puerto `0`)
- `FW-R1` (puerto `1`) ↔ `APP-SRV` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `AUDITOR` | `eth0` | `192.168.90.10/24` | `192.168.90.1` |
| `FW-R1` | `Gi0/0` | `192.168.90.1/24` | `—` |
| `FW-R1` | `Gi0/1` | `10.90.0.1/24` | `—` |
| `APP-SRV` | `eth0` | `10.90.0.10/24` | `10.90.0.1` |

## Tareas

1. Desde AUDITOR, descubrir puertos abiertos en 10.90.0.10 y 192.168.90.1.
2. En FW-R1, aplicar ACL_BLUETEAM bloqueando Telnet/SSH desde AUDITOR hacia el router y permitiendo únicamente TCP 443 hacia APP-SRV.
3. Repetir escaneo desde AUDITOR y verificar en 'show access-lists' los contadores de bloqueo (matches).

## Verificación

- En `FW-R1`: `show access-lists ACL_BLUETEAM` (espera: `deny`, `permit tcp`)
- En `FW-R1`: `show line vty 0 4` (espera: `ssh`)

## Preguntas de repaso

- **¿Qué comandos validan que el plano de control convergió correctamente?** Revisa las salidas indicadas en la sección de Verificación.
- **¿Cómo comprobarías tráfico real de extremo a extremo?** Inicia captura PCAP en el enlace troncal o ejecuta `ping` / `traceroute` / `curl` entre extremos.
