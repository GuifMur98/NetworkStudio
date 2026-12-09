# LVM Avanzado: Extender LV en Caliente, Crear Swap y Persistir en fstab

## Objetivos
- Amplía un Logical Volume en caliente sin desmontar el servicio, crea un volumen `lv_swap` activo con `swapon` y valida `/etc/fstab` mediante `mount -a`.
- Configurar, verificar y validar por CLI los resultados exigidos (intermedio · ~35 min).
- Recursos recomendados en GNS3: **1 – 2 GB RAM**.

## Topología
**LNX-LVM2** (`noble-linux`), **SW1** (`vios-l2`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| LNX-LVM2 | `ens3` | `10.60.1.11/24` | — |

## Tareas
1. Sobre un VG `vg_ops`, crea `lv_web` (200M, ext4) montado en `/var/webdata` y extiéndelo en vivo +150M con `lvextend -r`.
2. Crea `lv_swap` de 128M, ejecútale `mkswap` y actívalo con `swapon`.
3. Añade la entrada UUID de `/var/webdata` y `lv_swap` en `/etc/fstab` y verifica `sudo mount -a`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **LNX-LVM2**: `sudo lvs --units m --noheadings` *(40 pts)*
- **LNX-LVM2**: `swapon --show` *(30 pts)*
- **LNX-LVM2**: `cat /etc/fstab` *(30 pts)*

## Preguntas de repaso
1. **¿Qué hace el modificador `-r` (`--resizefs`) en `lvextend -r -L +150M`?**
   - Amplía automáticamente el sistema de archivos (ext4/XFS) en caliente inmediatamente después de expandir el volumen lógico, evitando ejecutar `resize2fs` o `xfs_growfs` por separado.
2. **¿Por qué se recomienda identificar los sistemas de archivos en `/etc/fstab` mediante `UUID=` en vez de `/dev/sdX`?**
   - El orden de detección de discos `/dev/sdX` o `/dev/vdX` puede cambiar tras reiniciar o añadir hardware, mientras que el UUID es persistente por sistema de archivos.
3. **¿Qué comando verifica que todas las entradas de `/etc/fstab` sean sintácticamente válidas antes de reiniciar?**
   - `sudo mount -a` (y `sudo findmnt --verify`), que intenta montar todas las entradas no montadas y reporta errores inmediatamente.
