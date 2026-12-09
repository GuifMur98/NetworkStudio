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

## Preguntas de repaso

1. **¿Qué diferencia de rol existe entre el sensor IPS de `FGT-EDGE` y `SENSOR-IDS` con Suricata en esta arquitectura Purple Team?**
   *`FGT-EDGE` actúa en línea (*inline*) en el perímetro para inspeccionar y bloquear activamente tráfico malicioso antes de entrar a la DMZ, mientras `SENSOR-IDS` realiza detección profunda fuera de banda y registra alertas estructuradas (`eve.json` / `fast.log`) para análisis SOC.*
2. **¿Qué significa el parámetro `flags:S;` en la regla Suricata `sid:1000101`?**
   *Indica que la firma solo coincidirá con paquetes TCP que tengan activo el bit SYN (inicio de conexión o escaneo SYN hacia el puerto 23), evitando generar alertas por paquetes posteriores de la sesión.*
3. **¿Para qué sirve ejecutar `sudo suricata -T` antes de reiniciar el servicio?**
   *Realiza una comprobación de sintaxis y carga de reglas en modo prueba (*test mode*), garantizando que no existan errores de formato o `sid` duplicados que impidan arrancar el motor Suricata.*
