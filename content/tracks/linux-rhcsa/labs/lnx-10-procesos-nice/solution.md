# Solución — Procesos, señales kill y prioridades nice/renice

## Comandos completos (`SRV1`)

```bash
nohup nice -n 15 sleep 600 >/dev/null 2>&1 &
ps -eo pid,ni,comm | grep sleep
```

*(Ejemplo adicional para ajustar la prioridad de un proceso existente o finalizarlo limpiamente)*:
```bash
# Cambiar prioridad de un PID en ejecución (requiere sudo para bajar de valor):
# sudo renice -n 10 -p <PID>
# Finalizar proceso con SIGTERM:
# kill -15 <PID>
```

## Explicación técnica
- `nice -n 15 sleep 600` inicia el proceso `sleep` sumándole `+15` a su valor *niceness* predeterminado (`0`), cediendo tiempo de CPU a tareas interactivas o críticas en sistemas congestionados.
- `nohup ... >/dev/null 2>&1 &` ignora la señal `SIGHUP` (por si se cierra la terminal), redirige `stdout` y `stderr` fuera de `nohup.out` y ejecuta el proceso en segundo plano (`&`), devolviendo el control inmediato del prompt.
- `ps -eo pid,ni,comm` consulta directamente el campo `ni` en `/proc/<pid>/stat` junto con el PID y el nombre del ejecutable (`comm`), confirmando que el planificador CFS aplicó el nivel `+15`.

## Verificación esperada
```bash
ps -eo ni,comm | grep sleep
#  15 sleep
```
