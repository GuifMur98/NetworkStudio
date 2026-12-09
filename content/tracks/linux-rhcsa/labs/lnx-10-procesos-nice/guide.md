# Procesos, señales kill y prioridades nice/renice

## Objetivos
- Lanzar procesos en segundo plano desacoplados de la terminal actual mediante `nohup` y `&`.
- Ajustar la prioridad de planificación de CPU (*niceness*) al iniciar un proceso con `nice` y en tiempo de ejecución con `renice`.
- Inspeccionar PIDs, valores `NI` y comandos en ejecución con `ps -eo`.
- Comprender las señales POSIX más habituales (`SIGTERM`, `SIGKILL`, `SIGHUP`) enviadas con `kill`.

## Topología
Equipos en GNS3: **SRV1** (`noble-linux`), **GW1** (`vios-l3`).

**Enlaces:**
- `SRV1` (puerto `0` / `ens3`) ↔ `GW1` (puerto `0` / `Gi0/0`)

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.100.10/24` | `—` |

## Tareas
1. Lanza un proceso `sleep` de larga duración (por ejemplo `600` segundos) en segundo plano con prioridad de planificación baja (`nice` `+15`), asegurándote de que sobreviva al cierre de la sesión si es necesario (`nohup`).
2. Verifica en la tabla de procesos el identificador (`PID`), el valor de prioridad (`NI`) y el nombre del binario usando `ps -eo pid,ni,comm`.

## Verificación
Ejecuta **Evaluar Laboratorio** mientras el proceso `sleep` sigue activo; el evaluador automático comprobará en `SRV1`:
- **SRV1**: `ps -eo ni,comm | grep sleep` — espera `15` y `sleep` *(100 pts)*

## Preguntas de repaso
- **¿Cuál es el rango de valores `nice` en Linux y qué extremo tiene mayor prioridad de CPU?** El rango va de `-20` (máxima prioridad de planificación) a `+19` (mínima prioridad); un usuario estándar solo puede asignar valores positivos (`0` a `19`), mientras que valores negativos requieren privilegios de `root`.
- **¿Cuál es la diferencia entre `kill -15` (`SIGTERM`) y `kill -9` (`SIGKILL`)?** `SIGTERM` solicita al proceso terminar ordenadamente (permitiendo cerrar archivos y liberar memoria), mientras que `SIGKILL` es interceptada por el kernel para finalizar el proceso de inmediato sin posibilidad de limpieza.
- **¿Para qué sirve `renice` frente a `nice`?** `nice` define la prioridad al lanzar un comando nuevo, mientras que `renice` modifica la prioridad de un proceso que ya está en ejecución indicando su PID, usuario o grupo.
