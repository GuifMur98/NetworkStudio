# VRF-Lite con Route Leaking Controlado vía MP-BGP Route-Targets

## Objetivos

- Aísla dos departamentos en VRFs distintas (CORP y SERVICIOS) sobre un mismo router y comparte únicamente la red de servicios comunes importando/exportando Route-Targets.
- Aplicar configuraciones CLI de nivel profesional y validar tablas de control/estado.
- Diagnosticar posibles asimetrías o bloqueos mediante comandos `show` / `diagnose` / `ss`.

## Topología

Equipos en GNS3: **CORE-VRF** (`vios-l3`), **CORP-PC** (`vpcs`), **SRV-COMMON** (`vpcs`).

**Enlaces:**
- `CORE-VRF` (puerto `0`) ↔ `CORP-PC` (puerto `0`)
- `CORE-VRF` (puerto `1`) ↔ `SRV-COMMON` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `CORE-VRF` | `Gi0/0` | `10.10.1.1/24` | `—` |
| `CORE-VRF` | `Gi0/1` | `10.99.1.1/24` | `—` |
| `CORP-PC` | `Ethernet0` | `10.10.1.10/24` | `10.10.1.1` |
| `SRV-COMMON` | `Ethernet0` | `10.99.1.10/24` | `10.99.1.1` |

## Tareas

1. Crear vrf definition CORP (RD 65000:10) y vrf definition SERVICIOS (RD 65000:99).
2. Configurar import/export mutuo de Route-Target 65000:99 y 65000:10 y redistribuir connected bajo BGP address-family ipv4 vrf.
3. Verificar aislamiento inicial vs acceso controlado entre 10.10.1.10 y 10.99.1.10.

## Verificación

- En `CORE-VRF`: `show ip route vrf CORP` (espera: `10.99.1.0`)
- En `CORE-VRF`: `show vrf brief` (espera: `CORP`, `SERVICIOS`)

## Preguntas de repaso

- **¿Qué comandos validan que el plano de control convergió correctamente?** Revisa las salidas indicadas en la sección de Verificación.
- **¿Cómo comprobarías tráfico real de extremo a extremo?** Inicia captura PCAP en el enlace troncal o ejecuta `ping` / `traceroute` / `curl` entre extremos.
