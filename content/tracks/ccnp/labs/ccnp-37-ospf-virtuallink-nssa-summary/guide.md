# OSPF Multi-Área: Área NSSA No-Summary, ABR Range y Virtual-Link

## Objetivos

- Conecta un área desconectada al backbone mediante Virtual-Link, convierte el área remota en Totally NSSA y resume prefijos inter-área en el ABR.
- Aplicar configuraciones CLI de nivel profesional y validar tablas de control/estado.
- Diagnosticar posibles asimetrías o bloqueos mediante comandos `show` / `diagnose` / `ss`.

## Topología

Equipos en GNS3: **R1-BB** (`vios-l3`), **R2-ABR** (`vios-l3`), **R3-EDGE** (`vios-l3`).

**Enlaces:**
- `R1-BB` (puerto `0`) ↔ `R2-ABR` (puerto `0`)
- `R2-ABR` (puerto `1`) ↔ `R3-EDGE` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `R1-BB` | `Gi0/0` | `10.0.12.1/30` | `—` |
| `R2-ABR` | `Gi0/0` | `10.0.12.2/30` | `—` |
| `R2-ABR` | `Gi0/1` | `10.0.23.1/30` | `—` |
| `R3-EDGE` | `Gi0/0` | `10.0.23.2/30` | `—` |
| `R3-EDGE` | `Loopback10` | `172.30.10.1/24` | `—` |

## Tareas

1. Configurar Área 0 entre R1-BB y R2-ABR, y Área 20 NSSA entre R2-ABR y R3-EDGE.
2. Configurar 'area 20 nssa no-summary' en R2-ABR y 'area 20 nssa' en R3-EDGE.
3. Redistribuir Loopback10 en R3-EDGE como LSA Type 7 y observar conversión a Type 5 en R1-BB.

## Verificación

- En `R2-ABR`: `show ip ospf` (espera: `NSSA`, `no summary`)
- En `R1-BB`: `show ip ospf database external` (espera: `172.30.10.0`)
- En `R3-EDGE`: `show ip route ospf` (espera: `O*IA 0.0.0.0/0`)

## Preguntas de repaso

- **¿Qué comandos validan que el plano de control convergió correctamente?** Revisa las salidas indicadas en la sección de Verificación.
- **¿Cómo comprobarías tráfico real de extremo a extremo?** Inicia captura PCAP en el enlace troncal o ejecuta `ping` / `traceroute` / `curl` entre extremos.
