# Tareas programadas: cron, at y systemd timers

## Objetivos
- Programar tareas periódicas a nivel de sistema utilizando archivos modulares en `/etc/cron.d/`.
- Interpretar correctamente los 5 campos temporales de cron (`minuto hora día_mes mes día_semana`) más el campo de usuario requerido en `/etc/cron.d/`.
- Comparar el uso de `cron` clásico frente a trabajos puntuales (`at`) y temporizadores nativos (`systemd.timer`).

## Topología
Equipos en GNS3: **SRV1** (`noble-linux`), **GW1** (`vios-l3`).

**Enlaces:**
- `SRV1` (puerto `0` / `ens3`) ↔ `GW1` (puerto `0` / `Gi0/0`)

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.100.10/24` | `—` |

## Tareas
1. Crea el archivo `/etc/cron.d/ns_backup` con una entrada que ejecute un comando de respaldo o registro (por ejemplo `/usr/bin/date >> /var/log/ns_cron.log`) exactamente a las **02:30** todos los días bajo la cuenta `root`.
2. Asegura que el archivo tenga permisos seguros (`0644`, propietario `root`) y verifica que el servicio `cron` (o `crond`) esté activo.

## Verificación
Ejecuta **Evaluar Laboratorio** tras crear la tarea programada; el evaluador automático comprobará en `SRV1`:
- **SRV1**: `cat /etc/cron.d/ns_backup` — espera `30 2` y `root` *(100 pts)*

Revisa también el estado del demonio `cron` y los archivos activos:
```bash
systemctl status cron --no-pager || systemctl status crond --no-pager
ls -l /etc/cron.d/ns_backup
```

## Preguntas de repaso
- **¿Qué campo adicional llevan las entradas en `/etc/cron.d/` respecto a un `crontab -e` de usuario?** Incluyen el nombre del usuario ejecutor (en el sexto campo, justo antes del comando), ya que `/etc/cron.d/` pertenece a la configuración global del sistema.
- **¿Qué formato temporal representa `30 2 * * 1-5`?** Ejecuta la tarea a las 02:30 de lunes (`1`) a viernes (`5`).
- **¿Qué ventaja ofrecen los `systemd timers` frente a `cron`?** Registran todas sus salidas directamente en `journald`, soportan dependencias entre unidades, permiten ejecuciones diferidas si el equipo estuvo apagado (`Persistent=true`) y ofrecen precisión de subsegundo o aleatorización (`RandomizedDelaySec`).
