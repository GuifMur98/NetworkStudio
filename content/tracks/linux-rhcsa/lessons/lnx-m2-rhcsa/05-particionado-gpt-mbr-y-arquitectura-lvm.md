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
## Por Qué Todo Servidor Linux Empresarial Usa LVM
Las particiones físicas fijas se llenan y exigen downtime complejo para moverlas. **LVM (Logical Volume Manager)** desacopla los discos físicos del sistema de archivos creando un pool flexible:
- **PV (Physical Volume):** Disco o partición marcada con metadatos LVM (`pvcreate /dev/vdb1`).
- **VG (Volume Group):** Pool combinado (`vgcreate -s 16M vg_data /dev/vdb1`) con tamaño de Physical Extent configurable.
- **LV (Logical Volume):** Volumen lógico expuesto en `/dev/vg_data/lv_web` sobre el que corremos `mkfs.xfs` o `mkfs.ext4`.

## Particionado Scriptable con `parted`
```bash
parted -s /dev/vdb mklabel gpt
parted -s /dev/vdb mkpart primary 1MiB 1025MiB
parted -s /dev/vdb set 1 lvm on
udevadm settle
pvcreate /dev/vdb1
vgcreate vg_corp /dev/vdb1
lvcreate -n lv_datos -L 500M vg_corp
mkfs.xfs /dev/vg_corp/lv_datos
```
