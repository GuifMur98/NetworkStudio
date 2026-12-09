# Logs persistentes: journald y rsyslog

## Objetivos
- Habilitar el almacenamiento persistente en disco para `systemd-journald` frente al almacenamiento volátil en `/run/log/journal`.
- Configurar reglas personalizadas de clasificación por *facility* y severidad en `/etc/rsyslog.d/`.
- Reiniciar los servicios de registro y probar la escritura real de eventos mediante `logger` y `journalctl`.

## Topología
Equipos en GNS3: **SRV1** (`noble-linux`), **GW1** (`vios-l3`).

**Enlaces:**
- `SRV1` (puerto `0` / `ens3`) ↔ `GW1` (puerto `0` / `Gi0/0`)

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.100.10/24` | `—` |

## Tareas
1. Configura `Storage=persistent` en `/etc/systemd/journald.conf` (o en un archivo *drop-in* bajo `/etc/systemd/journald.conf.d/`) y asegúrate de que exista `/var/log/journal`.
2. Crea el archivo `/etc/rsyslog.d/90-local4.conf` redirigiendo todos los mensajes de la *facility* `local4.*` hacia `/var/log/netstudio.log`.
3. Reinicia `systemd-journald` y `rsyslog` (si está instalado) y genera una entrada de prueba con `logger -p local4.info`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar las configuraciones; el evaluador automático comprobará en `SRV1`:
- **SRV1**: `cat /etc/rsyslog.d/90-local4.conf` — espera `local4.*` y `/var/log/netstudio.log` *(100 pts)*

Adicionalmente, valida la persistencia del diario y el volcado en `rsyslog`:
```bash
ls -ld /var/log/journal
logger -p local4.info "Prueba netstudio"
journalctl --disk-usage
```

## Preguntas de repaso
- **¿Por qué los logs de `journald` se pierden tras un reinicio si no se configura `Storage=persistent`?** Porque en modo `auto` (sin `/var/log/journal`) o `volatile`, `systemd-journald` escribe únicamente en `/run/log/journal` sobre un sistema de archivos en RAM (`tmpfs`).
- **¿Qué indica la sintaxis `local4.*` en `/etc/rsyslog.d/`?** Selecciona todos los mensajes enviados a la *facility* `local4` sin importar su nivel de prioridad o severidad (`debug`, `info`, `warning`, `err`, `crit`, etc.).
- **¿Cómo consultas en `journalctl` únicamente los eventos de prioridad `err` o superior desde el arranque actual?** Ejecutando `journalctl -b -p err`.
