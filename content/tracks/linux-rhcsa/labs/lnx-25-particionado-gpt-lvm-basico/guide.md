# Almacenamiento Linux: Particionado GPT/Loop y Creación LVM (PV/VG/LV)

## Objetivos
- Crea un Volume Group `vg_studio` con extents de 16 MiB usando dispositivos de bloque virtuales o loopback y talla un Logical Volume XFS/ext4 montado en `/mnt/labdata`.
- Configurar, verificar y validar por CLI los resultados exigidos (intermedio · ~35 min).
- Recursos recomendados en GNS3: **1 – 2 GB RAM**.

## Topología
**LNX-STORAGE** (`noble-linux`), **SW1** (`vios-l2`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| LNX-STORAGE | `ens3` | `10.60.1.10/24` | — |

## Tareas
1. Prepara un disco loopback `/var/tmp/disk1.img` de 1 GiB asociado con `losetup -fP` (o usa `/dev/vdb` si está adjunto).
2. Aplica tabla GPT y una partición de 800 MiB tipo LVM con `parted`.
3. Inicializa el PV, crea `vg_studio` (`-s 16M`) y crea `lv_app` de 20 extents (`-l 20`).
4. Formatea `lv_app` en `ext4` y móntalo en `/mnt/labdata`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **LNX-STORAGE**: `sudo vgs --noheadings -o vg_name` *(35 pts)*
- **LNX-STORAGE**: `sudo lvs --noheadings -o lv_name` *(35 pts)*
- **LNX-STORAGE**: `mount | grep /mnt/labdata` *(30 pts)*

## Preguntas de repaso
1. **¿Qué función cumple la opción `-s 16M` al crear un Volume Group (`vgcreate`)?**
   - Fija el tamaño de cada *Physical Extent* (PE) en 16 MiB; por lo tanto, un LV creado con `-l 20` tendrá un tamaño exacto de `20 × 16 MiB = 320 MiB`.
2. **¿Por qué se utiliza `losetup -fP` cuando se practica LVM con imágenes `.img`?**
   - Asocia el archivo de respaldo al primer dispositivo loopback libre y fuerza al kernel a escanear la tabla de particiones GPT creando nodos `/dev/loopXp1`.
3. **¿Cuál es la jerarquía de capas en LVM de abajo hacia arriba?**
   - Dispositivo físico/partición (`pvcreate` -> PV) → Grupo de volúmenes (`vgcreate` -> VG) → Volumen lógico (`lvcreate` -> LV) → Sistema de archivos (`mkfs.ext4`) → Punto de montaje (`mount`).
