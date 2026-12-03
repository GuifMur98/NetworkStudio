# GRUB2, Systemd Targets (`multi-user`) y Análisis de Boot

## Objetivos
- Ajusta el tiempo de espera del gestor GRUB2 a 3 segundos, cambia el target por defecto a `multi-user.target` y mide servicios críticos con `systemd-analyze`.
- Configurar, verificar y validar por CLI los resultados exigidos (intermedio · ~30 min).
- Recursos recomendados en GNS3: **1 – 2 GB RAM**.

## Topología
**LNX-BOOT** (`noble-linux`), **SW1** (`vios-l2`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| LNX-BOOT | `ens3` | `10.60.1.13/24` | — |

## Tareas
1. Establece `multi-user.target` como target predeterminado (`systemctl set-default`).
2. Edita `/etc/default/grub` configurando `GRUB_TIMEOUT=3`.
3. Regenera la configuración GRUB con `update-grub` (o `grub2-mkconfig`) y guarda el reporte de `systemd-analyze blame | head -n 10` en `/tmp/boot-report.txt`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **LNX-BOOT**: `systemctl get-default` *(40 pts)*
- **LNX-BOOT**: `grep GRUB_TIMEOUT=3 /etc/default/grub` *(30 pts)*
- **LNX-BOOT**: `cat /tmp/boot-report.txt` *(30 pts)*
