# Compartición Samba/NFS y AutoFS: Montaje Automático Bajo Demanda

## Objetivos
- Publica un recurso compartido desde LNX-SRV y configura AutoFS en LNX-CLI para montarlo automáticamente al navegar al directorio.
- Configurar, verificar y validar por CLI los resultados exigidos (intermedio · ~40 min).
- Recursos recomendados en GNS3: **1 – 2 GB RAM**.

## Topología
**LNX-SRV** (`noble-linux`), **SW1** (`vios-l2`), **LNX-CLI** (`noble-linux`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| LNX-SRV | `ens3` | `10.60.2.10/24` | — |
| LNX-CLI | `ens3` | `10.60.2.20/24` | — |

## Tareas
1. Configura direcciones estáticas 10.60.2.10/24 en LNX-SRV y 10.60.2.20/24 en LNX-CLI.
2. En LNX-SRV exporta `/srv/autoshare` con permiso `rw` para `10.60.2.0/24` vía NFS (`exports`) y reinicia `nfs-server`.
3. En LNX-CLI configura AutoFS mapeando `/mnt/auto/corp` contra `10.60.2.10:/srv/autoshare` y comprueba `ls /mnt/auto/corp`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **LNX-SRV**: `sudo exportfs -v` *(50 pts)*
- **LNX-CLI**: `cat /etc/auto.corp` *(50 pts)*
