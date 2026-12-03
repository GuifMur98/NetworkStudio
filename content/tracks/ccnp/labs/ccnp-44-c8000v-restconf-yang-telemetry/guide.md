# RESTCONF, NETCONF/YANG y Streaming Telemetry en Catalyst C8000v

## Objetivos
- Habilita RESTCONF HTTPS y NETCONF YANG en Cisco Catalyst C8000v y consulta modelos IETF interfaces en JSON desde Linux.
- Configurar, verificar y validar por CLI los resultados exigidos (Avanzado · ~45 min).
- Recursos recomendados en GNS3: **5 GB RAM (cisco-c8000v + noble-linux)**.

## Topología
**C8K-1** (`cisco-c8000v`), **NETOPS-LINUX** (`noble-linux`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| C8K-1 | `GigabitEthernet1` | `10.90.0.1/24` | — |
| NETOPS-LINUX | `eth0` | `10.90.0.10/24` | 10.90.0.1 |

## Tareas
1. Configurar GigabitEthernet1 en C8K-1 (10.90.0.1/24) y usuario privilegio 15 (netops / Cisco123!).
2. Habilitar 'ip http secure-server', 'restconf' y 'netconf-yang' en C8K-1.
3. Consultar /restconf/data/ietf-interfaces:interfaces desde NETOPS-LINUX con curl.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **C8K-1**: `show platform software yang-management process` *(60 pts)*
- **NETOPS-LINUX**: `curl -sk -u netops:Cisco123! -H 'Accept: application/yang-data+json' https://10.90.0.1/restconf/data/ietf-interfaces:interfaces` *(40 pts)*
