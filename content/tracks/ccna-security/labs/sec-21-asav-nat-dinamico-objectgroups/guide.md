# Cisco ASAv Firewall: Object-Groups, Dynamic PAT y ACLs DMZ

## Objetivos

- Configura interfaces inside/outside/dmz con security-levels en Cisco ASAv, define Object-Groups de red/servicio y aplica Dynamic Auto-NAT.
- Aplicar configuraciones CLI de nivel profesional y validar tablas de control/estado.
- Diagnosticar posibles asimetrías o bloqueos mediante comandos `show` / `diagnose` / `ss`.

## Topología

Equipos en GNS3: **ASA1** (`asav`), **LAN-PC** (`vpcs`), **OUT-R** (`vios-l3`).

**Enlaces:**
- `ASA1` (puerto `0`) ↔ `OUT-R` (puerto `0`)
- `ASA1` (puerto `1`) ↔ `LAN-PC` (puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `ASA1` | `Gi0/0` | `203.0.113.2/30` | `—` |
| `ASA1` | `Gi0/1` | `192.168.21.1/24` | `—` |
| `OUT-R` | `Gi0/0` | `203.0.113.1/30` | `—` |
| `LAN-PC` | `Ethernet0` | `192.168.21.10/24` | `192.168.21.1` |

## Tareas

1. Configurar Gi0/0 (nameif outside, security-level 0) y Gi0/1 (nameif inside, security-level 100) en ASA1.
2. Crear object network OBJ_LAN 192.168.21.0/24 con nat (inside,outside) dynamic interface.
3. Añadir 'inspect icmp' en global_policy y verificar ping desde LAN-PC hacia 203.0.113.1.

## Verificación

- En `ASA1`: `show nameif` (espera: `outside`, `inside`)
- En `ASA1`: `show nat` (espera: `OBJ_LAN`, `dynamic interface`)
- En `ASA1`: `show running-config policy-map` (espera: `inspect icmp`)

## Preguntas de repaso

- **¿Qué comandos validan que el plano de control convergió correctamente?** Revisa las salidas indicadas en la sección de Verificación.
- **¿Cómo comprobarías tráfico real de extremo a extremo?** Inicia captura PCAP en el enlace troncal o ejecuta `ping` / `traceroute` / `curl` entre extremos.
