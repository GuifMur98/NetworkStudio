# Herramientas esenciales, find y redirección I/O

## Objetivos
- Separar los flujos estándar `stdout` (descriptor `1`) y `stderr` (descriptor `2`) en búsquedas sobre rutas del sistema.
- Localizar archivos regulares en `/etc` mediante `find` aplicando filtros de profundidad, tipo o fecha de modificación.
- Bifurcar la salida hacia un archivo y hacia otra tubería simultáneamente utilizando `tee`.

## Topología
Equipos en GNS3: **SRV1** (`noble-linux`), **GW1** (`vios-l3`).

**Enlaces:**
- `SRV1` (puerto `0` / `ens3`) ↔ `GW1` (puerto `0` / `Gi0/0`)

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.100.10/24` | `—` |

## Tareas
1. Ejecuta una búsqueda con `find` sobre `/etc` (por ejemplo archivos regulares con `-type f` o modificados recientemente con `-mtime`) descartando los errores de permiso denegado (`stderr`) hacia `/dev/null`.
2. Canaliza los resultados a través de `tee` para almacenar la lista completa en `/tmp/etc_files.txt` mientras cuentas el total de líneas encontradas con `wc -l`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras completar las tareas; el evaluador automático comprobará en `SRV1`:
- **SRV1**: `test -s /tmp/etc_files.txt && echo OK` — espera `OK` *(100 pts)*

Puedes revisar las primeras rutas capturadas y el conteo total con:
```bash
head -n 10 /tmp/etc_files.txt
wc -l /tmp/etc_files.txt
```

## Preguntas de repaso
- **¿Qué diferencia hay entre `cmd > file 2>&1` y `cmd 2>&1 > file` en Bash?** En la primera forma, `stdout` va al archivo y luego `stderr` copia el destino de `stdout` (ambos van al archivo); en la segunda, `stderr` copia la terminal original antes de redirigir `stdout` al archivo.
- **¿Para qué sirve el comando `tee` y cuándo usarías `tee -a`?** `tee` lee de `stdin` y escribe simultáneamente en `stdout` y en uno o más archivos; la bandera `-a` añade al final del archivo en lugar de sobrescribirlo.
- **¿Cómo harías para archivar los archivos encontrados por `find` en un `.tar.xz` (`tar -J`)?** Usando `find ... -print0 | tar --null -T - -cJf /tmp/archivo.tar.xz` para preservar espacios o caracteres especiales en los nombres.
