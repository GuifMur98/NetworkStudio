# Solución — Particionado GPT/Loop y Creación LVM (PV/VG/LV)

## 1. Preparación del dispositivo de bloque, tabla GPT y pila LVM en `LNX-STORAGE`

Cuando no existe un disco físico secundario conectado, simulamos un disco de `1 GiB` mediante un archivo disperso/continuo asociado a un dispositivo *loopback*. El uso de `losetup -fP` ordena al kernel escanear automáticamente las particiones GPT para exponer `/dev/loopXp1`. A partir de esa partición etiquetada con la bandera `lvm`, construimos la jerarquía **Physical Volume → Volume Group (PE de 16 MiB) → Logical Volume de 20 extents (`320 MiB`)**.

```bash
# 1. Crear imagen de disco de 1 GiB y asociar dispositivo loopback con escaneo de particiones (-P)
sudo dd if=/dev/zero of=/var/tmp/disk1.img bs=1M count=1024
LOOPDEV=$(sudo losetup -fP --show /var/tmp/disk1.img)
echo "Dispositivo asignado: $LOOPDEV"

# 2. Aplicar tabla GPT, crear partición de 800 MiB y activar flag LVM
sudo parted -s "$LOOPDEV" mklabel gpt mkpart primary 1MiB 800MiB set 1 lvm on
sudo partprobe "$LOOPDEV"

# 3. Construir PV, VG con Physical Extent de 16 MiB (-s 16M) y LV de 20 extents (-l 20)
sudo pvcreate "${LOOPDEV}p1"
sudo vgcreate -s 16M vg_studio "${LOOPDEV}p1"
sudo lvcreate -n lv_app -l 20 vg_studio

# 4. Formatear en ext4 y montar en /mnt/labdata
sudo mkfs.ext4 -L LABDATA /dev/vg_studio/lv_app
sudo mkdir -p /mnt/labdata
sudo mount /dev/vg_studio/lv_app /mnt/labdata
```

## 2. Persistencia en `/etc/fstab` y verificación

Para un volumen sobre disco físico real (`/dev/vdb1`), inscribe el **UUID** en `/etc/fstab` (`UUID=$(sudo blkid -s UUID -o value /dev/vg_studio/lv_app) /mnt/labdata ext4 defaults 0 2`) y valida con `sudo mount -a`. Ten en cuenta que los dispositivos `loop` basados en `/var/tmp` requieren un servicio o script al arranque si se desea reasociarlos tras reiniciar.

```bash
sudo pvs && sudo vgs && sudo lvs
mount | grep /mnt/labdata
```
