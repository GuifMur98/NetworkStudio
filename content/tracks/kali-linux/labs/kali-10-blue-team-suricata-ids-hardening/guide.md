# Purple Team Integrador: Detección Suricata IDS + Bloqueo FortiGate IPS

## Objetivos
- Lanza sondas Nmap/Telnet desde KALI-AUD atravesando un perímetro FortiGate hacia un sensor Suricata IDS en Linux y escribe reglas custom para alertar en `eve.json`.
- Configurar, verificar y validar por CLI los resultados exigidos (avanzado · ~55 min).
- Recursos recomendados en GNS3: **4 – 5 GB RAM**.

## Topología
**KALI-AUD** (`ubuntu-wireless-24-04-202604`), **FGT-EDGE** (`fortigate`), **SW-DMZ** (`vios-l2`), **SENSOR-IDS** (`noble-linux`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| KALI-AUD | `ens3` | `203.0.113.50/24` | 203.0.113.1 |
| FGT-EDGE | `port1 (EXT)` | `203.0.113.1/24` | — |
| FGT-EDGE | `port2 (DMZ)` | `10.88.5.1/24` | — |
| SENSOR-IDS | `ens3` | `10.88.5.10/24` | 10.88.5.1 |

## Tareas
1. Configura las interfaces y política de firewall en FGT-EDGE permitiendo tráfico hacia `10.88.5.10` con perfil IPS `high_security` y `logtraffic all`.
2. En SENSOR-IDS configura Suricata en `/etc/suricata/rules/local.rules` con una regla `sid:1000101` detectando intentos SYN al puerto 23 y pruebas HTTP `Nmap`.
3. Valida las firmas ejecutando `sudo suricata -T` e inspecciona alertas en `/var/log/suricata/fast.log` tras sondear desde KALI-AUD.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **FGT-EDGE**: `show firewall policy` *(50 pts)*
- **SENSOR-IDS**: `sudo grep 1000101 /etc/suricata/rules/local.rules` *(50 pts)*
