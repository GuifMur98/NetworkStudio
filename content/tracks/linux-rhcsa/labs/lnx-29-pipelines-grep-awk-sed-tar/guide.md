# Pipelines CLI: grep, awk, sed, find y Respaldo tar.bz2 Automatizado

## Objetivos
- Construye tuberías POSIX para filtrar usuarios estándar en `/etc/passwd`, buscar archivos de configuración `.conf` y empaquetar `/etc/ssh` en `.tar.bz2`.
- Configurar, verificar y validar por CLI los resultados exigidos (básico · ~30 min).
- Recursos recomendados en GNS3: **1 – 2 GB RAM**.

## Topología
**LNX-PIPE** (`noble-linux`), **SW1** (`vios-l2`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| LNX-PIPE | `ens3` | `10.60.1.14/24` | — |

## Tareas
1. Extrae con `awk` los nombres de usuario con UID >= 1000 en `/etc/passwd` hacia `/tmp/users_uid1000.txt`.
2. Busca archivos en `/etc` con extensión `.conf` menores a 50k y guarda la lista en `/tmp/small_confs.txt`.
3. Empaqueta y comprime `/etc/ssh` en `/tmp/ssh-backup.tar.bz2` usando `bzip2` (`tar -cjf`).

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **LNX-PIPE**: `cat /tmp/users_uid1000.txt` *(35 pts)*
- **LNX-PIPE**: `ls -lh /tmp/ssh-backup.tar.bz2` *(35 pts)*
- **LNX-PIPE**: `head -n 5 /tmp/small_confs.txt` *(30 pts)*
