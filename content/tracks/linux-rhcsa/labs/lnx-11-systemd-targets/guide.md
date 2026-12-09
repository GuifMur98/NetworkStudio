# Servicios systemd y targets de arranque

## Objetivos
- Escribir archivos de unidad personalizados (*unit files*) en `/etc/systemd/system/`.
- Comprender las secciones `[Unit]`, `[Service]` (`Type=oneshot` vs `Type=simple`) e `[Install]` (`WantedBy=multi-user.target`).
- Recargar el gestor de unidades (`systemctl daemon-reload`), habilitar servicios al arranque y verificar el *target* predeterminado (`systemctl get-default`).

## Topología
Equipos en GNS3: **SRV1** (`noble-linux`), **GW1** (`vios-l3`).

**Enlaces:**
- `SRV1` (puerto `0` / `ens3`) ↔ `GW1` (puerto `0` / `Gi0/0`)

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.100.10/24` | `—` |

## Tareas
1. Crea el archivo de unidad `/etc/systemd/system/ns-heartbeat.service` definiendo su descripción en `[Unit]`, el tipo de ejecución (`oneshot` o `simple`) junto con `ExecStart` en `[Service]`, y `WantedBy=multi-user.target` en `[Install]`.
2. Recarga la configuración del demonio `systemd` mediante `systemctl daemon-reload`, habilita e inicia el servicio con `systemctl enable --now ns-heartbeat.service` y comprueba el *target* predeterminado del sistema (`systemctl get-default`).

## Verificación
Ejecuta **Evaluar Laboratorio** tras habilitar la unidad; el evaluador automático comprobará en `SRV1`:
- **SRV1**: `systemctl is-enabled ns-heartbeat.service` — espera `enabled` *(55 pts)*
- **SRV1**: `systemctl get-default` — espera `target` *(45 pts)*

Para validar adicionalmente la ejecución y el estado de la unidad:
```bash
systemctl status ns-heartbeat.service --no-pager
```

## Preguntas de repaso
- **¿Por qué es obligatorio ejecutar `systemctl daemon-reload` después de crear o modificar un *unit file*?** Porque `systemd` mantiene en memoria caché las definiciones de unidades; sin `daemon-reload` no detectará archivos nuevos ni cambios en las directivas.
- **¿Qué diferencia existe entre `Type=simple` y `Type=oneshot`?** En `Type=simple` se espera que el proceso permanezca en primer plano mientras el servicio está activo; en `Type=oneshot` se ejecuta una tarea puntual que finaliza y deja el servicio en estado completado (opcionalmente persistente con `RemainAfterExit=yes`).
- **¿A qué *runlevel* clásico equivale `multi-user.target` y a cuál `graphical.target`?** `multi-user.target` equivale al antiguo runlevel 3 (consola multiusuario con red, sin entorno gráfico), y `graphical.target` al runlevel 5.
