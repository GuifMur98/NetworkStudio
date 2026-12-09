---
title: "Particionado GPT/MBR y Arquitectura LVM (PV, VG, LV)"
order: 5
duration: 45
objectives:
  - "Crear particiones GPT/MBR con `parted` y `gdisk`/`fdisk` declarando el tipo `Linux LVM (8e00)`."
  - "Inicializar Physical Volumes (`pvcreate`), agrupar Volume Groups (`vgcreate`) y asignar Logical Volumes (`lvcreate`)."
  - "Formatear sistemas de archivos `XFS` y `ext4` listos para producción empresarial."
examTopics: ["RHCSA-Storage", "GPT", "LVM"]
lab: "lnx-25-particionado-gpt-lvm-basico"
quiz:
  - q: "¿En qué secuencia estricta se construye un Logical Volume utilizable desde un disco nuevo `/dev/sdb`?"
    options:
      - "Partición/Disco -> Physical Volume (pvcreate) -> Volume Group (vgcreate) -> Logical Volume (lvcreate) -> mkfs"
      - "mkfs -> vgcreate -> pvcreate -> lvcreate"
      - "lvcreate -> pvcreate -> parted"
      - "mount -> vgcreate -> parted"
    answer: 0
    explain: "LVM abstrae discos en PVs, los agrupa en un VG común y talla volúmenes flexibles (LVs) antes de formatear."
  - q: "¿Qué diferencia clave ofrece la tabla de particiones GPT frente a MBR clásico?"
    options:
      - "Soporta discos mayores a 2 TB, hasta 128 particiones primarias sin extendidas y copia redundante CRC32"
      - "Solo funciona con FAT32"
      - "Limita a 4 particiones por disco"
      - "No permite arranque UEFI"
    answer: 0
    explain: "GPT supera el límite de 2.2 TB y la restricción de 4 particiones primarias de MBR."
  - q: "¿Qué flag de `lvcreate` define el tamaño usando número exacto de Physical Extents (ej. 50 extents)?"
    options:
      - "`-l 50` (minúscula para extents / porcentaje `-l 100%FREE`), frente a `-L` (tamaño en M/G)"
      - "`-L 50%` exclusivamente"
      - "`-p 50`"
      - "`-x 50`"
    answer: 0
    explain: "En RHCSA es clásico diferenciar `-L 500M` (capacidad) de `-l 50` (extents, ej. Physical Extents de 16 MiB)."
  - q: "¿Qué comando actualiza la tabla de particiones en el kernel Linux sin reiniciar tras modificar particiones con `parted` o `fdisk`?"
    options:
      - "udevadm settle / partprobe"
      - "systemctl restart sshd"
      - "iptables -F"
      - "chcon -R"
    answer: 0
    explain: "`partprobe /dev/sdb` y `udevadm settle` notifican al kernel las nuevas particiones inmediatas."
---
## Para qué sirve este tema

Las particiones físicas tradicionales tienen límites rígidos: si `/var` o `/srv/datos` se quedan sin espacio, mover datos o reorganizar cilindros contiguos implica tiempo de inactividad complejo y riesgo de pérdida de información. En entornos empresariales y en el examen **RHCSA EX200**, casi todos los sistemas utilizan **LVM (Logical Volume Manager)** sobre tablas **GPT** o **MBR** para abstraer los discos físicos en un conjunto elástico de almacenamiento capaz de crecer, recibir nuevos discos e incorporar particiones sin detener el servicio.

## 1. Tablas de Particiones MBR vs GPT y Registro en el Kernel

Antes de inicializar LVM, todo disco nuevo (`/dev/sdb`, `/dev/vdb`, `/dev/nvme0n2`) requiere definir su esquema de particionado mediante herramientas interactivas (`fdisk`, `gdisk`) o no interactivas orientadas a scripts (`parted -s`). Conocer las diferencias entre **MBR** (*Master Boot Record*) y **GPT** (*GUID Partition Table*) evita errores de diseño en discos grandes o arranque UEFI:

| Característica | MBR (msdos) | GPT (GUID Partition Table) |
| :--- | :--- | :--- |
| **Tamaño máximo de disco** | Hasta **2 TiB** | Hasta **8 ZiB** (prácticamente ilimitado) |
| **Número de particiones** | Máximo **4 primarias** (o 3 primarias + 1 extendida con lógicas) | Hasta **128 particiones** nativas sin extendidas |
| **Redundancia e integridad** | Tabla única al inicio; sin checksum | Copia primaria + copia secundaria al final con **CRC32** |
| **Código de tipo Linux LVM** | `8e` (en `fdisk`) | `8e00` (`gdisk`) o flag `lvm on` (`parted`) |
| **Firmware habitual** | BIOS Legacy | UEFI (también usable para discos de datos en BIOS) |

Tras escribir cambios en la tabla de particiones con `parted`, `fdisk` o `gdisk`, el kernel puede conservar en memoria la geometría anterior si el disco tenía particiones montadas. Ejecuta siempre **`udevadm settle`** o **`partprobe /dev/vdb`** y verifica con `lsblk` antes de continuar con LVM; de lo contrario, `pvcreate` devolverá que el dispositivo `/dev/vdb1` no existe todavía.

## 2. Arquitectura LVM: PV, VG, Physical Extents y LV

LVM organiza el almacenamiento en tres capas lógicas bien definidas que separan el hardware del sistema de archivos:

1. **Physical Volume (PV):** Es un disco completo o una partición marcada con etiqueta de metadatos LVM (`pvcreate /dev/vdb1`). Puede inspeccionarse con `pvs` y `pvdisplay`.
2. **Volume Group (VG):** Agrupa uno o varios PVs en un único repositorio de capacidad (`vgcreate vg_corp /dev/vdb1`). Al crearlo, el espacio se divide en bloques fijos llamados **Physical Extents (PE)**, cuyo tamaño por defecto es **4 MiB**, aunque en RHCSA suele especificarse un tamaño personalizado como `-s 16M` o `-s 32M`.
3. **Logical Volume (LV):** Es el volumen virtual tallado desde el VG (`lvcreate`), expuesto al sistema operativo en `/dev/vg_corp/lv_datos` (enlace simbólico hacia `/dev/mapper/vg_corp-lv_datos`).

Al crear un LV es crucial distinguir las opciones de tamaño: **`-L 500M`** (mayúscula) solicita una capacidad exacta en MiB/GiB, mientras que **`-l 50`** (minúscula) asigna un número exacto de **Physical Extents** (por ejemplo, 50 extents de 16 MiB equivalen a 800 MiB), o porcentajes como `-l 100%FREE` y `-l 50%VG`.

## 3. Flujo Completo de Creación y Formateo (`XFS` vs `ext4`)

Una vez creado el LV, debe formatearse con un sistema de archivos antes de montarlo. RHEL 9 utiliza **XFS** por defecto debido a su escalabilidad en paralelo y rendimiento en archivos grandes, mientras que **ext4** sigue siendo muy usado cuando se requiere compatibilidad o capacidad de reducción offline.

```bash
# 1. Particionar de forma no interactiva con GPT y marcar bandera LVM
sudo parted -s /dev/vdb mklabel gpt
sudo parted -s /dev/vdb mkpart primary 1MiB 1025MiB
sudo parted -s /dev/vdb set 1 lvm on
sudo partprobe /dev/vdb
sudo udevadm settle

# 2. Construir la pila LVM con Physical Extent de 16 MiB
sudo pvcreate /dev/vdb1
sudo vgcreate -s 16M vg_corp /dev/vdb1
sudo lvcreate -n lv_datos -l 30 vg_corp

# 3. Formatear el Logical Volume en XFS (o mkfs.ext4) y validar
sudo mkfs.xfs /dev/vg_corp/lv_datos
sudo pvs
sudo vgs
sudo lvs
lsblk -f /dev/vdb
```

## 4. Extensión en Caliente (`lvextend -r`), Swap en LVM y Montaje `/etc/fstab`

Una de las pruebas prácticas más evaluadas en **RHCSA EX200** es ampliar un Volume Group añadiendo un segundo disco (`vgextend`), expandir el Logical Volume junto con su sistema de archivos en línea sin desmontar (`lvextend -r`), crear particiones/volúmenes **Swap** y registrar todo por **UUID** en `/etc/fstab`:

```bash
# Ampliar VG con nuevo PV y extender LV + filesystem XFS/ext4 simultáneamente (-r)
sudo pvcreate /dev/vdc1
sudo vgextend vg_corp /dev/vdc1
sudo lvextend -r -L +512M /dev/vg_corp/lv_datos

# Crear e inicializar área de intercambio Swap persistente en LVM
sudo lvcreate -n lv_swap -L 512M vg_corp
sudo mkswap /dev/vg_corp/lv_swap
sudo swapon /dev/vg_corp/lv_swap
swapon --show

# Validar montaje persistente en /etc/fstab (UUID obtenido con blkid)
# UUID=<uuid-lv_datos>  /mnt/datos  xfs   defaults  0 0
# UUID=<uuid-lv_swap>   none        swap  defaults  0 0
sudo mount -a
sudo findmnt --verify
```

> **Reducción segura (solo `ext4`, nunca `XFS`):** En **XFS no es posible encoger** un volumen existente (`xfs` solo admite crecer); en `ext4`, la reducción exige obligatoriamente desmontar antes (`umount`), revisar (`e2fsck -f`) y usar `lvreduce -r -L <nuevo_tamaño>`.

## Errores comunes

- Ejecutar `pvcreate /dev/vdb` directamente sobre el disco completo sin crear partición cuando el estándar del examen exige partición con tipo `Linux LVM (8e00 / lvm on)`.
- Olvidar ejecutar `partprobe` o `udevadm settle` tras particionar, obteniendo errores de dispositivo inexistente al lanzar `pvcreate`.
- Confundir **`-L 50`** (50 extents erróneos: en realidad pide 50 MiB) con **`-l 50`** (50 Physical Extents del VG).
- Formatear la partición cruda (`/dev/vdb1`) con `mkfs.xfs` en vez de formatear el Logical Volume (`/dev/vg_corp/lv_datos`), destruyendo los metadatos LVM del PV.

## Checklist antes de avanzar

- [ ] Distingo límites y usos de MBR frente a GPT y asigno correctamente el tipo `Linux LVM`.
- [ ] Notifico cambios de partición al kernel con `partprobe` y `udevadm settle` antes de crear PVs.
- [ ] Calculo tamaños de LV tanto por capacidad (`-L`) como por número de Physical Extents (`-l`) tras fijar `-s` en `vgcreate`.
- [ ] Verifico toda la pila de almacenamiento mediante `pvs`, `vgs`, `lvs` y `lsblk -f`.
