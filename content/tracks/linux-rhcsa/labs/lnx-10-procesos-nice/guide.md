### Procesos, señales kill y prioridades nice/renice
Inspecciona carga CPU con ps/top, lanza procesos en segundo plano con baja prioridad y ajusta nice.

#### Comandos clave
```bash
nohup nice -n 15 sleep 600 >/dev/null 2>&1 &
```
