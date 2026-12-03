```bash
sudo dd if=/dev/zero of=/var/tmp/disk1.img bs=1M count=1024
LOOPDEV=$(sudo losetup -f --show /var/tmp/disk1.img)
sudo parted -s "$LOOPDEV" mklabel gpt mkpart primary 1MiB 800MiB set 1 lvm on
sudo partprobe "$LOOPDEV"
sudo pvcreate "${LOOPDEV}p1"
sudo vgcreate -s 16M vg_studio "${LOOPDEV}p1"
sudo lvcreate -n lv_app -l 20 vg_studio
sudo mkfs.ext4 /dev/vg_studio/lv_app
sudo mkdir -p /mnt/labdata
sudo mount /dev/vg_studio/lv_app /mnt/labdata
```
