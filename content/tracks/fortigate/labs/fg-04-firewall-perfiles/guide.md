# FortiGate 7.x: firewall, logging y perfiles de seguridad

## Objetivos

- Comprender el orden de evaluación de políticas en FortiGate (*first-match*, de arriba hacia abajo).
- Implementar una regla explícita previa de denegación para bloquear tráfico inseguro (`TELNET`).
- Aplicar inspección de seguridad UTM/NGFW (`av-profile`, `webfilter-profile` e `ips-sensor`) sobre tráfico saliente autorizado.
- Habilitar el registro completo de sesiones (`logtraffic all`) para visibilidad y auditoría de tráfico permitido y denegado.

## Topología

Dispositivos desplegados en GNS3: **FGT1** (`fortigate`), **ISP-R1** (`vios-l3`) y **PC1** (`vpcs`).

**Enlaces de interconexión:**
- `FGT1` (puerto `0` / `port1`) ↔ `ISP-R1` (puerto `0` / `Gi0/0`)
- `FGT1` (puerto `1` / `port2`) ↔ `PC1` (puerto `0` / `eth0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `FGT1` | `port1` | `198.51.100.2/30` | `198.51.100.1` |
| `FGT1` | `port2` | `10.20.20.1/24` | `—` |
| `ISP-R1` | `Gi0/0` | `198.51.100.1/30` | `—` |
| `PC1` | `eth0` | `10.20.20.10/24` | `10.20.20.1` |

## Tareas

1. Configura `port1` (`198.51.100.2/30`, WAN) y `port2` (`10.20.20.1/24`, LAN) en `FGT1`, además de la ruta estática por defecto hacia `198.51.100.1` y la interfaz `Gi0/0` de `ISP-R1`.
2. Crea primero una política de firewall explícita en `FGT1` (`port2 -> port1`) que deniegue el servicio `TELNET` con `action deny` y `set logtraffic all`.
3. Crea una segunda política saliente (`port2 -> port1`) con `action accept`, `nat enable` y `utm-status enable` aplicando los perfiles `"default"` en `av-profile`, `webfilter-profile` e `ips-sensor`.
4. Activa el registro de todas las sesiones (`set logtraffic all`) en la política de salida para auditar tráfico permitido e inspeccionado.
5. Verifica el orden de las políticas y los perfiles UTM asignados mediante CLI.

## Verificación

Ejecuta **Evaluar Laboratorio** tras aplicar la configuración y comprueba en consola:

- En `FGT1`: `show system interface port1` (espera: `198.51.100.2 255.255.255.252`).
- En `FGT1`: `show firewall policy` (espera: política de bloqueo con `service "TELNET"` y `action deny` ubicada antes de la política con `utm-status enable`, `av-profile "default"`, `webfilter-profile "default"`, `ips-sensor "default"` y `logtraffic all`).
- En `FGT1`: `diagnose firewall iprope list 100004` para confirmar los IDs activos y su secuencia en el kernel.

## Preguntas de repaso

- **¿Qué ocurriría si la política general `ACCEPT` con `service "ALL"` se colocara antes que la política `DENY` para `TELNET`?**
  Como FortiGate evalúa las políticas de arriba hacia abajo y detiene la búsqueda en la primera coincidencia (*first-match*), todo tráfico Telnet coincidiría con la regla `ACCEPT` y la regla de bloqueo nunca se evaluaría.
- **¿Cuál es la diferencia entre `set logtraffic utm` y `set logtraffic all` en una política?**
  `utm` solo genera registros cuando un perfil de seguridad detecta o bloquea un evento, mientras que `all` registra cada sesión que coincide con la política, facilitando auditorías forenses completas.
- **¿Qué perfiles exige FortiOS habilitar mediante `set utm-status enable` antes de asociarlos en una política?**
  Los perfiles de inspección de contenido (Antivirus, Web Filter, IPS, Application Control, DNS Filter), además de un perfil `ssl-ssh-profile` para definir inspección de certificados o profunda.
- **¿Por qué sigue siendo recomendable crear una política `deny` explícita con logging si existe un *implicit deny* al final?**
  Porque permite auditar con granularidad qué servicio fue bloqueado (`TELNET`) y registrar los intentos en los logs locales o en FortiAnalyzer sin depender de la configuración global de logging del *implicit deny*.
