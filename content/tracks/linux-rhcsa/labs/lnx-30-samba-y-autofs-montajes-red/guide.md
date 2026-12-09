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

## Preguntas de repaso
1. **¿Qué ventaja ofrece AutoFS frente a un montaje estático tradicional en `/etc/fstab`?**
   - Monta el recurso de red únicamente bajo demanda cuando un usuario o servicio accede al directorio y lo desmonta tras un tiempo de inactividad, evitando bloqueos en el arranque si el servidor NFS no está disponible.
2. **¿Qué papel cumplen `/etc/auto.master` (o `/etc/auto.master.d/*.autofs`) y `/etc/auto.corp`?**
   - `auto.master` define el punto base (`/mnt/auto`) y apunta al mapa indirecto `/etc/auto.corp`, donde se declara el subdirectorio (`corp`), las opciones de montaje y el origen NFS remoto.
3. **¿Para qué sirve `sudo exportfs -rav` tras modificar `/etc/exports` en `LNX-SRV`?**
   - Re-exporta inmediatamente todos los directorios definidos en `/etc/exports` sin reiniciar el servicio `nfs-server` y muestra en pantalla los permisos activos.
