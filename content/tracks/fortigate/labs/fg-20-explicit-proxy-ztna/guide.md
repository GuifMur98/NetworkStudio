# FortiGate Explicit Web Proxy: TCP 8080 y Reglas proxy-policy

## Objetivos
- Habilita el servicio Explicit Web Proxy en la interfaz LAN del FortiGate y controla la salida HTTP/HTTPS de clientes Linux mediante proxy-policy.
- Configurar, verificar y validar por CLI los resultados exigidos (intermedio · ~35 min).
- Recursos recomendados en GNS3: **3 GB RAM**.

## Topología
**FGT1** (`fortigate`), **WAN-R1** (`vios-l3`), **SW-LAN** (`vios-l2`), **CLIENT1** (`noble-linux`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| FGT1 | `port1 (WAN)` | `203.0.113.2/30` | — |
| FGT1 | `port2 (LAN)` | `192.168.60.1/24` | — |
| WAN-R1 | `Gi0/0` | `203.0.113.1/30` | — |
| CLIENT1 | `ens3` | `192.168.60.10/24` | 192.168.60.1 |

## Tareas
1. Habilita `config web-proxy explicit` en el puerto HTTP 8080.
2. Activa `set explicit-web-proxy enable` sobre `port2` en FGT1.
3. Crea una regla en `config firewall proxy-policy` de tipo `explicit-web` permitiendo navegación web desde `port2` hacia `port1`.
4. Verifica desde CLIENT1 usando `curl -x http://192.168.60.1:8080 ...` o revisando el listener activo en FortiGate.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **FGT1**: `show web-proxy explicit` *(35 pts)*
- **FGT1**: `show system interface port2` *(30 pts)*
- **FGT1**: `show firewall proxy-policy` *(35 pts)*
