# Automatización NetOps desde Linux hacia Router Cisco vía SSH/Python

## Objetivos

- Conecta un servidor Linux de gestión con un router Cisco IOS en GNS3, configura SSHv2 en Cisco y ejecuta un script automatizado de inventario y respaldo desde Linux.
- Aplicar configuraciones CLI de nivel profesional y validar tablas de control/estado.
- Diagnosticar posibles asimetrías o bloqueos mediante comandos `show` / `diagnose` / `ss`.

## Topología

Equipos en GNS3: **MGMT-LINUX** (`noble-linux`), **R1-CORE** (`vios-l3`).

**Enlaces:**
- `MGMT-LINUX` (puerto `0`) ↔ `R1-CORE` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `MGMT-LINUX` | `eth0` | `10.88.0.10/24` | `—` |
| `R1-CORE` | `Gi0/0` | `10.88.0.1/24` | `—` |

## Tareas

1. Habilitar SSHv2 en R1-CORE (domain-name, crypto key generate rsa modulus 2048, usuario admin privilege 15).
2. Probar acceso SSH desde MGMT-LINUX hacia 10.88.0.1.
3. Guardar running-config en MGMT-LINUX mediante script Python/SSH.

## Verificación

- En `R1-CORE`: `show ip ssh` (espera: `SSH Enabled`, `version 2`)
- En `MGMT-LINUX`: `ls -la /tmp/backup-r1.cfg` (espera: `backup-r1.cfg`)

## Preguntas de repaso

- **¿Qué comandos validan que el plano de control convergió correctamente?** Revisa las salidas indicadas en la sección de Verificación.
- **¿Cómo comprobarías tráfico real de extremo a extremo?** Inicia captura PCAP en el enlace troncal o ejecuta `ping` / `traceroute` / `curl` entre extremos.
