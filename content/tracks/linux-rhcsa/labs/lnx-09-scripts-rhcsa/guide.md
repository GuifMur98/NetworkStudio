# Scripts de shell para automatización RHCSA

## Objetivos
- Diseñar scripts idempotentes que validen la presencia de parámetros posicionales (`$#`).
- Emitir mensajes estructurados hacia `syslog` / `journald` mediante el comando `logger`.
- Controlar flujos de error con códigos de retorno diferenciados (`exit 1`, `exit 2`).

## Topología
Equipos en GNS3: **SRV1** (`noble-linux`), **GW1** (`vios-l3`).

**Enlaces:**
- `SRV1` (puerto `0` / `ens3`) ↔ `GW1` (puerto `0` / `Gi0/0`)

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.100.10/24` | `—` |

## Tareas
1. Crea el script `/usr/local/bin/audit_rhcsa.sh` con encabezado `#!/bin/bash` y permisos ejecutables (`+x`).
2. Valida dentro del script que el usuario haya pasado al menos un argumento (`$1` como nombre o patrón de servicio), abortando con un mensaje de uso y código de salida no cero si falta.
3. Registra cada ejecución de auditoría en el registro del sistema mediante `logger` (etiqueta `-t rhcsa`) y comprueba el estado del servicio con `systemctl is-active` o consulta equivalente.

## Verificación
Ejecuta **Evaluar Laboratorio** tras crear el script; el evaluador automático comprobará en `SRV1`:
- **SRV1**: `test -x /usr/local/bin/audit_rhcsa.sh && grep -q logger /usr/local/bin/audit_rhcsa.sh && echo PASS` — espera `PASS` *(100 pts)*

Prueba manualmente tanto un caso sin argumentos como un servicio activo (por ejemplo `ssh`):
```bash
/usr/local/bin/audit_rhcsa.sh
/usr/local/bin/audit_rhcsa.sh ssh
journalctl -t rhcsa -n 5
```

## Preguntas de repaso
- **¿Qué representan las variables especiales `$0`, `$1` y `$#` en Bash?** `$0` contiene el nombre con el que se invocó el script, `$1` el primer argumento posicional y `$#` la cantidad total de argumentos recibidos.
- **¿Por qué resulta útil `logger -t etiqueta` en scripts de automatización?** Porque escribe eventos directamente en el subsistema `syslog`/`journald` con marca de tiempo, PID y etiqueta filtrable mediante `journalctl -t etiqueta`.
- **¿Qué significa que un script sea idempotente?** Significa que ejecutarlo una o múltiples veces sobre el mismo sistema produce exactamente el mismo estado final sin generar duplicados ni fallos destructivos.
