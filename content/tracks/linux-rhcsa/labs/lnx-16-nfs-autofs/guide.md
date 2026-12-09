# Sistemas de archivos de red: NFS y autofs

## Objetivos
- Configurar un servidor NFS exportando directorios locales mediante `/etc/exports` y `exportfs`.
- Comprender las opciones de exportación clave (`rw`, `sync`, `no_subtree_check`, `no_root_squash` vs `root_squash`).
- Configurar montajes bajo demanda en clientes Linux mediante `autofs` o pruebas manuales con `mount.nfs`.

## Topología
Equipos en GNS3: **SRV1** (`noble-linux`), **SRV2** (`noble-linux`), **SW1** (`vios-l2`).

**Enlaces:**
- `SRV1` (puerto `0` / `ens3`) ↔ `SW1` (puerto `0`)
- `SRV2` (puerto `0` / `ens3`) ↔ `SW1` (puerto `1`)

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.100.10/24` | `—` |

*(Configura `SRV2` en el mismo segmento `192.168.100.0/24`, por ejemplo `192.168.100.20/24`, conectado a través de `SW1`.)*

## Tareas
1. En **SRV1**, crea el directorio `/srv/nfs_share` (con un archivo de prueba dentro), define su exportación en `/etc/exports` otorgando acceso de lectura/escritura (`rw`) y publica la exportación con `exportfs -rav` y el servicio NFS.
2. En **SRV2**, verifica las exportaciones disponibles con `showmount -e 192.168.100.10` y configura un mapa de montaje automático con `autofs` (o valida el montaje directo con `mount -t nfs`) hacia `/mnt/nfs_share`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras exportar el recurso en `SRV1`; el evaluador automático comprobará en `SRV1`:
- **SRV1**: `cat /etc/exports` — espera `/srv/nfs_share` y `rw` *(100 pts)*

Para comprobar la publicación activa y el montaje desde el cliente:
```bash
# En SRV1:
sudo exportfs -v
# En SRV2:
showmount -e 192.168.100.10
```

## Preguntas de repaso
- **¿Qué diferencia hay entre `root_squash` (comportamiento por defecto) y `no_root_squash` en NFS?** `root_squash` mapea las peticiones del usuario `root` remoto hacia el usuario sin privilegios `nobody`/`nfsnobody`, protegiendo el servidor; `no_root_squash` mantiene los privilegios de `root` sobre el recurso exportado.
- **¿Por qué se prefiere `autofs` frente a entradas permanentes en `/etc/fstab` para montajes NFS?** Porque `autofs` monta el sistema de archivos únicamente cuando un usuario o proceso accede a la ruta y lo desmonta tras un tiempo de inactividad, evitando bloqueos en el arranque si el servidor NFS no está accesible.
- **¿Qué puertos utiliza NFSv4 frente a NFSv3?** NFSv4 opera de forma consolidada sobre TCP/2049 sin depender de `rpcbind`/`portmapper` ni puertos dinámicos adicionales para `mountd` o `statd`.
