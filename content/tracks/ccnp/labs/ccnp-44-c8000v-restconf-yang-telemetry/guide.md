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

## Preguntas de repaso
1. **¿Qué procesos internos gestiona `show platform software yang-management process` en Catalyst 8000v?**  
   Muestra el estado de demonios clave como `confd` (motor YANG/NETCONF), `nesd`, `syncfd`, `ncsshd` (NETCONF sobre SSH) y `nginx`/`restconfd` para peticiones HTTPS RESTCONF.
2. **¿Por qué `ip http authentication local` es necesario al usar RESTCONF con usuarios locales?**  
   Indica al servidor HTTP/HTTPS de IOS-XE que valide las credenciales Basic Auth recibidas contra la base de usuarios locales (o AAA si se configura `aaa`) antes de conceder acceso al árbol YANG.
3. **¿Cómo se diferencia Streaming Telemetry (MDT) del polling tradicional con SNMP o RESTCONF?**  
   En Telemetry basada en modelos YANG (`telemetry ietf subscription`), el router empuja datos periódicamente o por cambio (`on-change`) vía gRPC/NETCONF hacia un colector, evitando el sobrecoste de consultas periódicas desde el NMS.
